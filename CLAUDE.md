# Tela Home — telahome.store

Ev tekstili markası için statik e-ticaret sitesi. Build adımı yok: düz HTML/CSS/JS,
GitHub Pages üzerinden yayınlanıyor.

## Yayın

Site **GitHub Pages** ile yayınlanıyor — repo `laleerkaslan-source/tela-home`,
kaynak `main` dalı, kök dizin. Yayınlamak için `main`'e push etmek yeterli:

```bash
git push origin main       # GitHub Pages otomatik yeniden kurar (~1 dk)
```

Önünde **Cloudflare proxy** var (alan adı Cloudflare'da yönetiliyor, hesap:
Laleerkaslan@gmail.com) ama içerik GitHub'dan geliyor.

`wrangler.jsonc` içindeki **`gun2`** worker'ı canlı alan adına bağlı DEĞİL —
`npx wrangler deploy` yalnızca `gun2.laleerkaslan.workers.dev` adresini günceller,
telahome.store'u etkilemez. Staging olarak kullanılabilir.

**CSS/JS 4 saat tarayıcı önbelleğinde, HTML yalnızca 10 dakika.** Canlı başlıklar:
`index.html` → `max-age=600`, `style.css` ve `script.js` → `max-age=14400`. Yani
HTML'i değiştirip CSS'e de dokunursan, son 4 saatte siteye girmiş herkes **yeni
HTML'i eski CSS ile** görür — yeni sınıflar için hiçbir kural olmadığından sayfa
bozuk çizilir. 18 Aralık 2026'da ana sayfa hero'su tam bu yüzden mobilde bozuk
yayına çıktı.

Bu yüzden **hem CSS hem yerel JS linkleri sürümlü**: `href="../style.css?v=20261218"`,
`src="/cookie-banner.js?v=20261218"` (49 stylesheet + 69 script linki; `alez/style.css`
dahil, CDN'den gelen dış scriptler hariç). **Paylaşılan bir CSS/JS dosyasını
değiştirirsen sürümü de güncelle**, yoksa değişiklik 4 saat boyunca ziyaretçilerin
bir kısmına ulaşmaz:

```bash
# tarih damgasini tum linklerde yeniden bas
python3 -I - <<'EOF'
import io, re, pathlib, datetime
s = datetime.date.today().strftime('%Y%m%d')
d = re.compile(r'((?:href|src)="(?!https?:)(?!//)[^"]*\.(?:css|js))\?v=\d+"')
for p in pathlib.Path('.').rglob('*.html'):
    if '.git' in p.parts: continue
    t = io.open(p, encoding='utf-8').read()
    y, n = d.subn(lambda m: m.group(1) + '?v=' + s + '"', t)
    if n: io.open(p, 'w', encoding='utf-8').write(y)
EOF
```

Doğrulama `curl`'de **sorgu eklemeden** yapılmalı — `?v=` ile çekersen her zaman
taze kopya gelir ve ziyaretçinin gördüğünü ölçmemiş olursun.

İki ayrı hariç tutma dosyası var, ikisini de güncel tut:
- `_config.yml` → GitHub Pages (canlı site) için geçerli olan
- `.assetsignore` → yalnızca `gun2` worker'ı için

E-posta için Cloudflare Email Routing kullanılıyor, cPanel maili değil.

## Mimari

**Tek alan adı**: `telahome.store`. Eskiden üç ayrı alt alan adı vardı; SEO otoritesini
böldükleri için ana alan adı altına taşındılar (2026-09-04):

| Eski alt alan | Yeni yol | Eski repo (arşiv) |
|---|---|---|
| `alez.telahome.store` | `/alez/` | `~/Projeler/alez-telahome` |
| `punch.telahome.store` | `/kirlent/` | `~/Projeler/punch-telahome` |
| `masaortu.telahome.store` | `/masa-ortusu/` | `~/Projeler/masaortu-telahome` |

Artık **tüm değişiklik bu repoda** yapılır. Eski repolar yalnızca arşiv — oraya bir şey
yazma.

#### Alt alan adı yönlendirmeleri (Cloudflare Redirect Rules)

Yönlendirmeler Cloudflare panelinde, **sıraya duyarlı** biçimde duruyor. Sıra bozulursa
genel kural istisnaları yutar ve sessizce 404 üretir — yeni kural eklerken daima genel
`/alez/` kuralının **üstüne** koy:

| # | Kural | Eşleşme | Hedef |
|---|---|---|---|
| 1 | `alezblog` | `alez.telahome.store/blog/alez-nasil-secilir.html` | `/blog/alez-nasil-secilir.html` |
| 2 | `alez-iade` | `alez.telahome.store/iade-sartlari.html` | `/iade-teslimat.html` (**adı değişti**) |
| 3 | `alez-ortak-sayfalar` | 6 ortak sayfa (filtre ifadesi + `concat()`) | kökte aynı ad |
| 4 | `/alez/` | `alez.telahome.store/*` | `/alez/${1}` (genel kural) |
| 5-7 | `punch`, `masaortüsü`, `tela` | — | — |

İlk üçü **istisna**: eski alt alan adında alez'e ait olmayan sayfalar da vardı
(`sepet`, `odeme`, `odeme-sonuc`, `kvkk`, `cerez-politikasi`,
`mesafeli-satis-sozlesmesi`, `iade-sartlari`). Bunlar yeni sitede **kökte** duruyor,
`/alez/` altında değil — genel kural bunlara `/alez` eklediği için 404 veriyorlardı
(18 Aralık 2026'da düzeltildi). 10 kural hakkının 7'si kullanılıyor.

Eski adreslerin tamamını test etmek için arşiv repodaki dosya listesini kullan:

```bash
cd ~/Projeler/alez-telahome
for p in $(find . -name '*.html' -not -path './.git/*' | sed 's|^\./||'); do
  code=$(curl -sS --max-time 8 -o /dev/null -L -w '%{http_code}' "https://alez.telahome.store/$p")
  [ "$code" != "200" ] && echo "/$p -> $code"
done
```

34 adresin **29'u 200 dönmeli**. 404 kalması doğru olan beş adres: `404.html`,
`admin.html`, `video-ad.html`, eski GSC doğrulama dosyası ve `punch.html`
(kırlent satıştan kalktı).

### Sepet

- Depolama: `localStorage`, anahtar **`telaCart`**. Mantık `cart.js` içindeki `Cart` nesnesinde.
- Tüm bölümler aynı alan adında olduğu için sepet doğrudan `localStorage`'a yazılıyor.
  `shared-cart.js` içindeki `AYNI_ORIGIN` bayrağı iframe köprüsünü devre dışı bırakır;
  köprü (`cart-bridge.html`) yalnızca alt alan adı döneminin kalıntısı.
- **Sepete eklenen görsel yolları mutlak olmalı** (`/alez/images/...`). Göreli yol
  verilirse sepet başka bir sayfada çizildiğinde 404 veriyor.
- Ürün sayfalarındaki "Hemen Satın Al" düğmeleri sepete ekleyip `/odeme.html`'e gider
  (iyzico akışı). QNB Pay sabit linkleri artık kullanılmıyor.

### Ödeme

- İki ödeme yöntemi var, `odeme.html` üstündeki `.pay-select` ile seçiliyor:
  **kredi/banka kartı** (iyzico) ve **kapıda nakit ödeme**.
- Kapıda ödemenin arka ucu yok: form doğrulandıktan sonra sipariş + adres bilgisi
  önceden doldurulmuş bir WhatsApp mesajına çevrilip `wa.me/905063977307` açılıyor.
  Yöntem değiştiğinde `yontemiUygula()` alanları, başlığı ve butonu güncelliyor.
- **E-posta her iki yöntemde de isteğe bağlı.** Kart ödemesinde boş bırakılırsa,
  iyzico `buyerEmail`'i zorunlu tuttuğu için istek `siparis-<telefon>@telahome.store`
  ile gönderiliyor — bu adres yalnızca kayıt alanı, posta gitmiyor. Girilen e-posta
  varsa olduğu gibi iletiliyor; hatalı biçimde girilirse form yine engelliyor.
- Kapıda ödeme `on-bilgilendirme.html` md.4 ve `mesafeli-satis-sozlesmesi.html` md.5.1'de
  beyan edilmiş durumda — ödeme yöntemlerini değiştirirsen bu iki metni de güncelle.
- **GA4 `purchase` ürün listesini `telaSonSiparis` anahtarından okuyor.** `odeme.html`
  ödemeyi başlatırken (create-payment isteğinden hemen önce) sepetin anlık kopyasını
  bu anahtara yazıyor; `odeme-sonuc.html` `purchase`'ı bu listeyle basıp anahtarı
  `telaCart` ile birlikte siliyor. Doğrudan sepetten okunmuyor, çünkü purchase
  basıldıktan hemen sonra sepet temizleniyor ve müşteri ödeme sırasında başka
  sekmede sepeti değiştirebiliyor — o durumda purchase ürünsüz giderdi. Sepet
  yapısını değiştirirsen **üç yeri birlikte güncelle**: kopyayı yazan yer, okuyan
  yer ve silen yer. `localStorage` yazılamazsa ödeme engellenmiyor, yalnızca ürün
  listesi boş gidiyor.
- **Ödeme hunisinde dört ölçüm noktası var, dördü birden okunmalı.** `begin_checkout`
  sayfa *açıldığında* basılıyor, `purchase` ise ancak ödeme başarıyla dönünce — ikisi
  arasında uzun bir boşluk vardı ve müşterinin nerede düştüğü okunamıyordu (28 günde
  19 `begin_checkout`, 2 `purchase` görülüyordu ama sebebi bilinmiyordu). 18 Aralık
  2026'da iki ara etkinlik eklendi:

  | Etkinlik | Ne zaman | Ne anlatır |
  |---|---|---|
  | `begin_checkout` | ödeme sayfası açıldı, sepet dolu | ilgi |
  | `add_payment_info` | alıcı formu doğrulandı, `/create-payment` çağrılıyor | niyet |
  | `kart_formu_cizildi` | iyzico formu ekranda belirdi (`cizildi: evet/hayir`) | teknik başarı |
  | `purchase` | ödeme başarıyla döndü | satış |

  `cizildi: hayir`, müşterinin **boş ekran görüp kurtarma mesajına düştüğü** durumdur
  (bkz. `formCizildiMi`). Bu sayı sıfırdan büyükse sorun iyzico bootstrap'inde,
  `add_payment_info` ile `purchase` arasındaki fark büyükse sorun kart adımında veya
  3D Secure'dadır. **Yeni ödeme yöntemi eklersen aynı dört noktayı o yola da koy**,
  yoksa huni yine okunamaz hale gelir.

- **Meta `InitiateCheckout` `<head>`'de değil, sepet dolu doğrulandıktan sonra
  basılıyor** (GA4 `begin_checkout`'un yanında), sepet tutarı ve ürünlerle birlikte.
  Eskiden sayfa yüklenirken koşulsuz basılıyordu: boş sepetle ödeme sayfasını açan
  ziyaretçi de "ödemeye başladı" sayılıyor ve Meta sepet değerini hiç öğrenmiyordu.
  Yeni etkinlik eklerken aynı kuralı izle — koşulsuz `<head>` etkinliği ekleme.
- **Kapıda ödemede Meta'ya `Lead` basılıyor, `Purchase` değil.** WhatsApp'a yönlenmek
  siparişin kesinleştiği anlamına gelmiyor (teyit telefonla alınıyor), bu yüzden
  Purchase basmak reklam raporuna olmayan ciro yazar. GA4 tarafında aynı an için
  `kapida_odeme_siparis` özel etkinliği var. Gerçek kapıda ödeme cirosu bu iki
  sayıdan değil, teyit edilen siparişlerden sayılmalı.
- **Google Ads dönüşümü `odeme-sonuc.html`'de, `<head>`'de değil.** Etiket
  `AW-17999309594`, dönüşüm `AW-17999309594/e1qJCI26l8kdEJrW3oZD`. GA4 `purchase`'ın
  yanında, `data.status === 'SUCCESS'` dalında basılıyor. Google'ın panelden verdiği
  kurulum metni `<head>` diyor — oraya konamaz: bu sayfaya **başarısız ödeme de
  dönüyor**, `<head>` çalıştığında sonuç henüz bilinmiyor ve her başarısız deneme
  satış sayılırdı. Ayrıca gerçek tutar ile ödeme ID'si `/check-payment` yanıtıyla
  geliyor; `<head>`'de `value` sabit 1 TL, `transaction_id` boş kalırdı.
  `transaction_id` olarak `data.paymentId` gidiyor — sayfa yenilenince aynı sipariş
  iki kez sayılmıyor.
- **Kapıda ödemede Google Ads dönüşümü basılmıyor**, Meta'da `Purchase` basılmadığı
  gibi: WhatsApp'a yönlenmek sipariş demek değil. Ads tarafında "lead" için ayrı bir
  dönüşüm etiketi tanımlı değil; gerekirse panelden yeni dönüşüm açılıp
  `kapida_odeme_siparis` anına bağlanmalı.
- **`#iyzipay-checkout-form` div'i `odeme.html`'den silinmemeli.** iyzico'nun
  `bundle.js`'i kart formunu çizmek için sayfada bu id'yi arar; bulamazsa `<body>`
  sonuna sınıfsız bir div üretir ve form 0 piksel yükseklikte görünmez kalır —
  müşteri boş ekran görür, hata mesajı da çıkmaz. `class="responsive"` formu sayfa
  içine gömer. `#iyzicoForm`'un *içine* konulamaz, çünkü oraya `innerHTML` ile
  yazılıyor. (Bu hata 4 Nisan – 17 Kasım 2026 arası canlıda duruyordu.)
- **`/create-payment` isteği 3 kez deneniyor.** iyzico'nun `api.iyzipay.com` ucu
  arada zaman aşımına düşüyor (Cloudflare 522, ölçüm: ~25 istekte 1). Hata geçici,
  sonraki deneme dönüyor. 5xx / ağ hatası / bozuk JSON tekrar denenir; HTTP 200 +
  `status != success` kalıcı sayılır ve tekrar denenmez.
- **Müşteriye ham teknik hata gösterilmiyor.** Worker'ın `data.error` alanı yalnızca
  konsola yazılır; ekrana iyzico'nun `data.message`'ı veya anlaşılır bir metin +
  WhatsApp numarası basılır. Eskiden `data.error` doğrudan gösteriliyordu ve müşteri
  "Unexpected token 'e'... is not valid JSON" görüyordu.
- Sağlayıcı **iyzico**. Kartın kendisi sitede işlenmiyor.
- Akış: `odeme.html` → `https://telahome-pay.laleerkaslan.workers.dev/create-payment`
  (ayrı bir Cloudflare Worker) → iyzico → dönüş `odeme-sonuc.html`.
- Worker'ın kodu bu repoda değil; Cloudflare hesabındaki `telahome-pay` worker'ında.
- Ödeme formu `novalidate` kullanıyor, doğrulama JS tarafında yapılıyor — tarayıcının
  yerleşik doğrulamasını geri açma, akış bozuluyor.

## Ölçümleme

**Ads tek hesap, GA4 çift.** Tüm sayfalar ana GA4 ve ana Google Ads etiketini taşıyor
(8 Aralık 2026'da site geneline yayıldı). Alez sayfalarında ayrıca alt alan adı
döneminden kalma eski bir GA4 mülkü duruyor; eski Ads hesabı 10 Aralık 2026'da
kaldırıldı. Yani alez trafiği iki GA4 mülküne birden düşüyor, Ads tarafında tek hesap var.

| Kimlik | Nerede | Not |
|---|---|---|
| `G-2JCWKJ63ZS` | 57 sayfa (hepsi) | Ana GA4 |
| `AW-17999309594` | 57 sayfa (hepsi) | Ana Google Ads, dönüşüm burada |
| `G-K295N30TQV` | 21 alez sayfası | Eski GA4, alt alan adı kalıntısı — bilerek duruyor |

Etiketsiz bırakılan üç sayfa: `cart-bridge.html` (iframe köprüsü),
`magaza/index.html` (yönlendirme stub'ı — saysaydı anasayfa mükerrer sayılırdı),
`test-odeme.html` (yayında değil).

- **`consent default` her zaman `config`'ten ÖNCE gelmeli.** Her sayfanın `<head>`
  bloğunda, `gtag('js',...)` satırından hemen önce duruyor ve `localStorage`'daki
  `tela_cookie_consent_v1` tercihini okuyor. Eskiden bu çağrı `cookie-banner.js`
  içindeydi; o dosya `</body>` öncesinde `defer` ile yüklendiği için `<head>`'deki
  `config`'ten SONRA çalışıyordu — ilk istekler izin durumu belli olmadan gidiyordu,
  yani banner'ın fiilen etkisi yoktu (8 Aralık 2026'da düzeltildi).
  `cookie-banner.js` artık yalnızca `consent update` basıyor. **Anahtar adını
  değiştirirsen `<head>` bloğunu ve `cookie-banner.js`'i birlikte güncelle.**
- **Çerez izin oranı ölçülüyor (18 Aralık 2026 – geçici).** `cookie-banner.js` iki
  etkinlik basıyor: banner gösterildiğinde `cerez_banner_goruntulendi` (payda) ve
  seçim yapıldığında `cerez_tercihi` (`analitik`, `pazarlama`, `kaynak: banner|modal`).
  **İkisinin farkı = banner'a hiç dokunmayanlar.** Amaç: Microsoft Clarity'yi çerez
  iznine bağlamanın kaç oturum kaybettireceğini tahmin etmek yerine ölçmek. Karar
  verilince bu iki etkinlik kaldırılabilir. Banner `odeme.html`, `sepet.html`,
  `odeme-sonuc.html` ve `cart-bridge.html`'de **hiç gösterilmiyor** (`EXCLUDE_PATHS`),
  dolayısıyla orada etkinlik de basılmaz — oran hesaplanırken bu sayfaları dışarıda
  tut.

- **Microsoft Clarity İKİ ayrı projeye bölünmüş** (19 Aralık 2026'da fark edildi;
  CLAUDE.md daha önce tek proje olduğunu söylüyordu, yanlıştı):

  | Proje | Nerede | Sayfa |
  |---|---|---|
  | `w4svk7xnzn` | 21 alez + 12 masa örtüsü sayfası | 33 |
  | `w4xtl7xrir` | anasayfa, blog, halı, salon takımı, **sepet, ödeme** | 21 |

  Bölünme alt alan adı döneminden kalma, tıpkı GA4 `G-K295N30TQV` gibi. **Sonucu:
  ürün sayfasından sepete giden yolculuk iki projeye bölünüyor** — masa örtüsü ürün
  sayfası bir projede, sepet ve ödeme diğerinde. Hiçbir projede oturumun tamamı
  görünmüyor, huni Clarity'den okunamaz. Birleştirilecekse hedef `w4xtl7xrir`
  olmalı (sepet ve ödeme orada); 33 sayfanın kimliği değişir. Yeni sayfa açarken
  bulunduğu bölümün kimliğini kullan, yoksa bölünme daha da karışır.

- **Clarity izne BAĞLI DEĞİL.** Her iki projenin kodu da `<head>`'de
  koşulsuz yükleniyor; kodda `clarity('consent')` çağrısı yok, `cookie-banner.js`
  yalnızca `gtag`'e izin basıyor. Banner Clarity'yi "Analitik Çerezler" altında
  sayıyor — yani ziyaretçi "Sadece Zorunlu" dese bile oturum tekrarı kaydediliyor.
  KVKK açığı; kapatılması kararı izin oranı ölçüldükten sonra verilecek. **Clarity'nin
  yapay zeka özetine tek başına güvenme**: site sahibinin kendi oturumlarını ayırt
  edemiyor ve 18 Aralık'ta başarıyla satın alan bir müşteriyi "ödemeyi tamamlayamadı"
  diye raporladı.

- **Alez sayfalarındaki `send_to` taşımayan GA4 etkinlikleri artık iki GA4
  mülküne birden gidiyor** (`whatsapp_click`, `begin_checkout`, `add_to_cart`).
  Tek alan adı olduğu için bu istenen durum; ana mülkte alez hunisi de görünüyor.
- **Eski Google Ads hesabı `AW-18037926782` kaldırıldı** (10 Aralık 2026). Kampanya
  ana hesapta (`AW-17999309594`); tıklama kimliği ile dönüşümün aynı hesapta olması
  gerektiği için eskisi 21 alez sayfasından silindi. **Eski GA4 `G-K295N30TQV` bilerek
  bırakıldı** — Ads'ten bağımsız, geçmiş verisi orada, zarar vermiyor.
- **`alez/index.html`'in kendi sipariş formu var** — site sepetinden ayrı, Google
  Apps Script'e (Sheets) POST ediyor. Eskiden form gönderildiği anda eski hesaba
  `conversion_event_purchase_1` + `purchase` basıyordu; hesapla birlikte bu iki
  etkinlik de kaldırıldı. **Ana hesaba taşınmadı**: dönüşüm form gönderiminde
  basılıyordu, yani sipariş henüz teyit edilmemişken — reklam raporuna olmayan ciro
  yazardı, kapıda ödemede `Purchase` yerine `Lead` basılmasıyla aynı gerekçe. Bu
  kanalın gerçek cirosu Sheets'teki teyit edilen siparişlerden sayılmalı. Ölçülmesi
  istenirse panelden ayrı bir "lead" dönüşümü açılmalı.

## Instagram akışı

Ana sayfadaki `#instagram` bölümü **otomatik dolar**: üçüncü parti widget yok,
kapak görselleri kendi sunucumuzda (`images/instagram/*.webp`, 420×420 kare,
WebP q78), HTML doğrudan `index.html` içine yazılır. Böylece sayfa hızlı kalır,
çerez onayı gerekmez ve görseller Google Görseller'de çıkabilir.

- Üreten: `scripts/instagram_feed.py`, çalıştıran:
  `.github/workflows/instagram.yml` — **her gün 06:00 UTC** (TR 09:00), ayrıca
  elle tetiklenebilir. Değişiklik varsa `github-actions[bot]` kendi commit'ler.
- İçerik `<!-- INSTAGRAM:BASLANGIC -->` ve `<!-- INSTAGRAM:BITIS -->`
  işaretleyicileri arasına yazılır. **Bu iki satırı silme**, yoksa betik
  "isaretleyiciler yok" deyip çıkar ve bölüm bir daha güncellenmez.
- Betik **yumuşak başarısız olur**: token geçersizse veya gönderi dönmezse
  mevcut içerik olduğu gibi kalır, iş kırmızı yanmaz, yalnızca `::warning::`
  düşer. Yani **akışın donduğunu fark etmek zor** — ayda bir bölüme bakmakta
  fayda var.

### Token (dikkat)

`IG_TOKEN` GitHub Secrets'ta. Instagram Login yoluyla alınıyor (`IGAA...` ile
başlar) ve **60 gün geçerli** — ama iş akışının son adımı (`Erişim anahtarını
yenile`) her gün `refresh_access_token` çağırıp yeni anahtarı `gh secret set`
ile `IG_TOKEN`'ın üzerine yazıyor. Yani anahtar kendini tazeliyor, elle
yenileme gerekmiyor.

**Bunun için ikinci bir secret şart: `SECRETS_PAT`** — bu depoda `Secrets: write`
yetkisi olan bir GitHub kişisel erişim anahtarı. Tanımlı değilse adım
`::warning::` basıp geçer: akış çalışmaya devam eder ama anahtar tazelenmez ve
60 gün sonra sessizce donar. Yenileme adımı `continue-on-error: true` olduğu için
iş hiçbir durumda kırmızı yanmaz.

Instagram, anahtarın tazelenebilmesi için **en az 24 saatlik** olmasını şart
koşuyor. Yeni anahtar eklendiğinin ilk günü yenileme adımı uyarı verir, bu
normaldir.

Meta **yeni** uygulamalarda bu yolu kapattı: "API setup with Instagram login is
not available for newer apps" diyip Unified Login'e yönlendiriyor. Oradaki şablon
altı izni **paket halinde** veriyor — `ads_management`, `ads_read`,
`instagram_content_publish`, `instagram_manage_messages`,
`instagram_manage_comments`, `instagram_basic` — ve izinler tek tek
seçilemiyor. **Bu paketi kabul etme**: gönderi okumak için reklam bütçesi
harcama ve müşteri adına yayın yapma yetkisi gerekmiyor (19 Aralık 2026'da
bilerek reddedildi). Token, alt alan adı döneminden kalan **eski `telahome`
uygulaması** üzerinden alınıyor; orada izinler üç tane ve reklam/yayınlama
içermiyor. Eski uygulama bir gün kapanırsa bu karar yeniden değerlendirilmeli.

Hesap `@telahome`, tür **MEDIA_CREATOR**. Üretici hesabı bilerek seçildi:
İşletme hesabında Reels müzik kütüphanesi ticari lisanslı parçalarla sınırlanıyor.
Karşılığında Instagram profilinde adres ve Shop butonu yok. `@telahome` hiçbir
Facebook sayfasına bağlı DEĞİL — bu yüzden Facebook Login yolu (betikteki
`_fb_login_ile`) bu hesapta çalışmaz; o kod yolu yalnızca sayfaya bağlı bir
hesaba geçilirse devreye girer.

## Yapay zekâ aramaları (GEO)

- **`llms.txt` sitenin yapay zekâya bakan yüzü.** ChatGPT, Perplexity ve benzerleri bu
  dosyayı okuyup müşteriye cevap veriyor. İçinde adres, çalışma saatleri, kargo, iade,
  **ödeme/taksit** bilgisi ve ürün listesi fiyatlarıyla birlikte duruyor.
  **Ürün eklerken, fiyat değiştirirken veya ödeme koşullarına dokunurken burayı da
  güncelle** — site doğru olup `llms.txt` eski kaldığında hata sessiz ilerliyor,
  çünkü sayfalarda hiçbir şey yanlış görünmüyor.
- `robots.txt` dosyanın yerini işaret ediyor; yolu değiştirirsen orayı da düzelt.
- Fiyat listesinin başındaki "Fiyatlar <ay> itibarıyladır" notunu güncel tut.

## Sayfalar

- Kök: `index.html`, `sepet.html`, `odeme.html`, `odeme-sonuc.html`, `404.html`
- Kategori: `masa-ortusu/index.html`, `hali/index.html`, `salon-takimi/index.html`
- Hizmet: `masa-ortusu/ozel-olcu-masa-ortusu.html` (ürün değil — özel ölçü dikim)
- Ürün: `alez/index.html`, `alez/fitted-alez.html`, `ayakkabi-hurcu.html`,
  `salon-takimi/diva-5-parca.html`, `hali/urun/hereke-hali.html`,
  `hali/urun/doga-kilim.html`,
  `masa-ortusu/urun/jumbo-masa-ortusu.html`,
  `masa-ortusu/urun/musamba-masa-ortusu.html`,
  `masa-ortusu/urun/pano-masa-ortusu.html`
- **Halı ve masa örtüsü iki katmanlı**: `index.html` kategori sayfası, ürünler
  `urun/` altında. Yeni ürün eklerken hem `urun/` altına sayfa aç hem kategori
  sayfasındaki karta ekle. (`masa-ortusu/index.html` eskiden tek ürün sayfasıydı,
  artık değil — üç ürüne link veren kategori sayfası.)
- Masa örtüsü ürün sayfaları **yalnızca `urun-detay.css`'i paylaşıyor**; ortak
  bir JS dosyaları YOK. Üç sayfanın da kendi `addToCart`'ı, sepet paneli ve
  varyant mantığı HTML'in içinde gömülü — birini değiştirirken **üçünü birden**
  güncelle. (Burada `urun-detay.js` diye bir dosya duruyordu ama hiçbir sayfa
  onu yüklemiyordu; 18 Aralık 2026'da düzenlenip hiçbir etkisi olmadığı
  görülünce silindi. Son hâli `ef9fc14` commit'inde. İleride gerçekten ortak bir
  dosya yaparsan üç sayfaya `<script src>` satırını eklemeyi unutma — bu dosya
  tam da o adım atlandığı için ölü kalmıştı.)
- **`/kirlent/` 404 vermeye DEVAM etmeli.** Punch kırlent ürün grubu satıştan
  kaldırıldı (commit `55a7b17`). `404.html` bu yolu tanıyıp "Punch kırlent satışımız
  sona erdi" mesajı ve diğer ürünlere link gösteriyor — kalıcı olarak kaldırılmış
  içerik için Google'ın önerdiği davranış bu. **200 dönen bir yönlendirme stub'ına
  çevirme**: o zaman yumuşak 404 olur ve durum kötüleşir. Search Console'da
  "Bulunamadı (404)" altında görünmesi hata değil, doğru sonucun raporlanmasıdır.

- **Kategori sayfası olmayan ürün klasörü bırakma.** `/salon-takimi/` 404 veriyordu
  ama Diva sayfasının `BreadcrumbList`'i o adresi ilan ediyordu — yani şema ölü bir
  URL'e işaret ediyordu, Google da oradan bulup 404 olarak raporladı. Yeni bir ürün
  klasörü açarken `index.html`'i de aç (`hali/index.html` deseni), görünür
  breadcrumb'ı ona bağla ve sitemap'e ekle.

- **`magaza/index.html` bir ürün/mağaza sayfası DEĞİL** — `noindex` işaretli,
  `telahome.store/#products` adresine giden 14 satırlık yönlendirme stub'ı. Mağaza
  listesi anasayfadaki `#products` bölümüdür; yeni ürün kartı oraya eklenir.
- `alez.html` kökte ayrı bir açılış sayfası ama canonical'ı `/alez/` — asıl alez ürün
  sayfası `alez/index.html`, içerik değişikliğini orada yap.
- `madam-gamze.html` ürün sayfası değil, `noindex` işaretli "Sipariş Özeti" sayfası.
- `test-odeme.html` repoda duruyor ama yayında değil (`_config.yml` + `.assetsignore`).
- Blog: `blog/` — 9 rehber yazısı + `blog/index.html`. Ayrıca `alez/blog.html` ve
  `alez/blog/` altında 18 alez yazısı var.
- Yasal: `mesafeli-satis-sozlesmesi.html`, `on-bilgilendirme.html`, `iade-teslimat.html`,
  `gizlilik-politikasi.html`, `kvkk.html`, `cerez-politikasi.html`

## Dikkat edilecekler

- **Taksit VAR.** (Eskiden bu satır "taksit yok" diyordu — yanlıştı, 17 Kasım 2026'da
  düzeltildi.) iyzico panelinde *Ayarlar → Taksit ve Komisyon Oranları* altında 2/3/6/9/12
  taksit yedi kart ailesi için açık; canlı ödeme formunda 2.450 TL'lik sepette 2/3/6
  taksit göründüğü doğrulandı. **Vade farkını müşteri ödüyor** — panelde "Hesaba
  Aktarılacak Tutar" her taksit satırında aynı (%95,46), yani taksit satıcıya maliyet
  getirmiyor. Beyan **üç** yerde: `on-bilgilendirme.html` md.4,
  `mesafeli-satis-sozlesmesi.html` md.5.1 ve `llms.txt` — panelden taksit ayarını
  değiştirirsen üçünü de güncelle, aksi halde mevzuata aykırı çelişki oluşur.
  `llms.txt` 17 Kasım düzeltmesinde unutulmuştu: 17 Aralık 2026'ya kadar "taksit yoktur"
  diyordu, yani yapay zekâ asistanları bir ay boyunca müşteriye yanlış cevap verdi.
  `odeme-sonuc.html` md.116'daki taksit gösterimi artık savunma amaçlı değil, fiilen
  kullanılıyor — silme.
  *Neden yanlış bilindi:* kart formu 4 Nisan – 17 Kasım 2026 arası hiç açılmıyordu
  (eksik `#iyzipay-checkout-form` div'i), bu yüzden taksit fiilen kimseye görünmedi ve
  metinler "taksit yok" diye yazıldı. Form düzelince çelişki ortaya çıktı.
- **Ürün sayfasındaki taksit kutusu** `style.css` + `script.js` içinde; sayfaya tek
  satır gerekiyor: `<div class="taksit-box" data-taksit-fiyat="2450"></div>`.
  Oranlar `script.js`'teki `TAKSIT_ORANLARI` sabitinde, iyzico panelinden alınma —
  panelde oran değişirse orayı güncelle. Tutarlar **tam lira ve "~" ile** gösteriliyor;
  iyzico'nun hesabı kuruşta tutmadığı (kendi ekranında bile 1 kuruş tutarsızlık var)
  için kuruşlu tutar yazma, yanıltıcı olur. Bağlayıcı tutar ödeme ekranındaki.
  Şu an yalnızca `salon-takimi/diva-5-parca.html`'de deneme olarak duruyor.
  Açılışta GA4'e `taksit_goruntule` etkinliği gidiyor — yayıp yaymamaya bu veriyle
  karar verilecek.
- **Yeni bir fiyat bandına taksit kutusu eklerken önce ödeme formunda o taksitlerin
  gerçekten çıktığını doğrula.** 9 ve 12 taksit panelde tanımlı ama 2.450 TL'lik
  sepette iyzico sunmadı. Olmayan taksiti vaat etmek yanıltıcı ticari uygulama olur.
- **Stokta olmayan ürünler `stok.js`'teki listede.** Ürün sayfasındaki satın alma
  butonlarını kaldırmak YETMİYOR: ürün daha önce sepete eklendiyse `localStorage`'da
  duruyor ve müşteri doğrudan `/odeme.html`'e gidip stokta olmayan ürünün parasını
  ödeyebiliyor — sonra iade, komisyon kaybı ve özür gerekiyor. `odeme.html` bu listeye
  bakıp ürünü sepetten çıkarıyor ve müşteriye açıklama + WhatsApp numarası gösteriyor.
  **Liste şu an boş** — `ayakkabi-hurcu` 8 Aralık 2026'da stoğa girdi, sayfa tekrar
  satışta. Mekanizma yerinde duruyor; bir ürün tükendiğinde **dört yeri birlikte
  güncelle**, yarısı yapılırsa sayfa yalan söyler: (1) `stok.js`'teki listeye id,
  (2) satın alma butonları yerine "Gelince Haber Ver" + adet seçici gizli,
  (3) JSON-LD `availability` → `OutOfStock`, (4) "Stokta var" rozeti "Şu an stokta
  yok" olur. Stok dönünce aynı dördü ters yönde. Örnek: `bdd3fa1` (stok dışına alma)
  ve onu geri alan commit; talimat `stok.js` başındaki yorumda da duruyor.

- **Doğa Kilim fiyatı tek bir sabitten üretiliyor** (24 Aralık 2026).
  `hali/urun/doga-kilim.html` içindeki `M2_FIYAT = 1375` metrekare birim fiyatı; hazır
  ölçülerin buton fiyatları da bu formülden çıkıyor (80x150 = 1,2 m² = 1.650 TL,
  120x180 = 2,16 m² = 2.970 TL). Birim fiyat değişirse **dört yeri birlikte güncelle**:
  `M2_FIYAT`, iki hazır ölçü butonundaki `data-price` + görünen metin, `Product`
  şemasındaki `lowPrice`/`highPrice`, ve `llms.txt`. Hesap kuruş hatası vermesin diye
  cm × cm tam sayı aritmetiğiyle yapılıyor: `Math.round(en * boy * 1375 / 10000)`.
- **Doğa Kilim'de özel ölçü hem fiyatı hem iade hakkını değiştiriyor.** Müşteri en/boy
  girdiğinde hazır ölçü seçimi kalkıyor, fiyat yeniden hesaplanıyor ve **cayma hakkı
  uyarısı beliriyor** — özel ölçü ürünler Mesafeli Sözleşmeler Yönetmeliği md.15
  kapsamında iade edilemiyor, hazır ölçüler edilebiliyor. Bu ayrımı silme: sayfada
  "14 Gün İade" rozeti de duruyor ve uyarı olmadan çelişki oluşur. Sınırlar
  `EN_MIN/EN_MAX` (50-150 cm, tezgâh genişliği) ve `BOY_MIN/BOY_MAX` (50-500 cm);
  ikisi de üreticiden teyitli (24 Aralık 2026).
  Geçersiz ölçüde fiyat `—` oluyor ve `secimGecerliMi()` sepete eklemeyi engelliyor.
- **Doğa Kilim'in "renkli" seçeneği yayına alınmadı** (24 Aralık 2026): ürün üç renk
  satılıyor ama görseli yalnızca gri ve kahve için geldi. Fotoğrafsız renk eklenirse
  galeri kırık görsel gösterir. Eklerken **beş yer**: `GALERI`'ye üç görsel, `RENK_ADI`,
  HTML'deki buton + `.color-dot` (64×64 kare, doku yakın çekiminin ortasından türetiliyor),
  `Product` şemasındaki `image` + `color`, ve `llms.txt`. Teknik özellikler tablosundaki
  "Renk" satırı ile iki `meta description` da güncellenmeli.

- **Halı sayfalarında malzeme bilgisi tedarikçi metniyle çelişebilir.** Doğa Kilim'in
  pazarlama metni "jüt", özellik tablosu "yün" diyordu; kullanım alanı da mutfak/salon
  diye çelişiyordu. Doğrusu **jüt** ve **genel kullanım** (24 Aralık 2026'da teyit
  edildi). Yeni ürün eklerken iki kaynağı karşılaştır — malzeme `Product` şemasına,
  başlığa ve `llms.txt`'e giriyor, yanlışı yanıltıcı ticari beyan olur.

- **Stok artık VARYANT bazında da düşebilir** (24 Aralık 2026). Hereke halının krem
  rengi tükendi, yeşil satışta. `stok.js` eskiden yalnızca tam kimlik eşleştiriyordu;
  Hereke'nin sepet kimlikleri `hereke-hali-<renk>-<ebat>` olduğu için tek renk için
  12 satır yazmak gerekiyordu. Artık **sonu `*` olan girdi ön-ek olarak eşleşiyor**:
  `'hereke-hali-krem-*'` tek satırda 12 ebadı kapsıyor, `hereke-hali-yesil-*`'e
  dokunmuyor. Ürünün tamamı için eski düz kimlik yazımı aynen çalışıyor.
- **Bir RENK tükendiğinde izlenecek yol** (ürünün tamamı için olan dört adımdan farklı,
  çünkü ürün satışta kalıyor): (1) `stok.js`'e `<urun>-<renk>-*`, (2) renk butonuna
  `disabled` + `.tukendi` sınıfı + "Stokta yok" etiketi — **buton silinmiyor**, renk
  dönünce geri açmak tek adım, (3) varsayılan rengi satıştaki renge çevir
  (`selectedColor`, ana görsel `src` + `alt`, `og:image`), (4) `Product` şemasındaki
  `color` ve `image` listesinden tükenen rengi çıkar — `availability` **InStock
  kalır**, çünkü ürün hâlâ satılıyor, (5) teknik özellikler tablosu, `meta
  description`, kategori kartı metni ve `llms.txt`, (6) **kategori kartı görseli
  tükenen rengi gösteriyorsa yeniden üret** — `hereke-hali-kart.jpg` krem halıyı
  gösterirken kart "Yeşil" diyordu, yeşil görselden 400×500 türetildi. İlgili SSS
  varsa hem şemada hem gövdede aynı cümleyle güncelle (Google eşdeğerlik arıyor).
  Stok dönünce hepsi ters yönde.

- **Özel ölçü dikim bir HİZMET sayfası, ürün sayfası değil** (19 Aralık 2026).
  `masa-ortusu/ozel-olcu-masa-ortusu.html`: sepete ekleme yok, tek dönüşüm WhatsApp.
  `Service` + `BreadcrumbList` + `FAQPage` şeması var, `Product` **yok** —
  sabit fiyat olmadığı için `offers` yazılamaz, uydurulursa yapılandırılmış veri
  ihlali olur. Fiyat **ölçüye göre teklif**, teslim **3-7 gün**; bu iki bilgi
  sayfada, `FAQPage` şemasında ve `llms.txt`'te geçiyor — **değişirse üçünü
  birlikte güncelle.**
- **Özel ölçü üründe cayma hakkı YOK** ve bu üç yasal metinde zaten beyan edilmiş:
  `mesafeli-satis-sozlesmesi.html` md.15 ("özel kesim masa örtüsü" adıyla),
  `on-bilgilendirme.html` md.15 ve `iade-teslimat.html` md.5. Hizmet sayfasının
  SSS'inde de aynısı yazıyor. **Sayfada "14 gün iade" yazma** — site genelindeki
  vaat bu üründe geçerli değil, çelişki yaratır.
- Sayfa `urun/urun-detay.css`'i kullanıyor (kategori sayfası gibi 1170 satır
  satır içi CSS kopyalanmadı); yalnızca `.svc-*` blokları sayfa içinde.
  Sepet ikonu çekmece açmıyor, doğrudan `/sepet.html`'e gidiyor — bu sayfada
  sepete eklenecek ürün olmadığı için çekmece JS'i taşınmadı.
- **`FAQPage` şeması eklediğin her soru sayfada GÖRÜNÜR olmalı.** Google yapılandırılmış
  veri politikası görünmeyen içeriğin işaretlenmesini yasaklıyor; aksi halde şema yok sayılır,
  kötü durumda manuel işlem gelir. 18 Aralık 2026'da 27 FAQ şemalı sayfanın 14'ünde sorular
  yalnızca JSON-LD'de duruyordu, hiçbiri sayfada yoktu. Görünür bölüm **şemadan üretilmeli**,
  elle iki kez yazılmamalı — yoksa zamanla birbirinden ayrışır ve Google eşdeğerlik arıyor.
  Kontrol için: `python3 -I /tmp/faqkontrol.py` (betik repoda değil, gerekirse yeniden yaz:
  her sayfanın `FAQPage` sorularını gövdedeki `<h3>`/`<summary>` + `<p>` çiftleriyle karşılaştır).
  Dikkat: regex yazarken `.*?` + `re.S` etiket sınırını aşar, `(?:(?!</h3>).)*` kullan.
  Anasayfada ve `alez/fitted-alez.html`'de `<details class="faq-item">` biçimi var,
  stil `style.css` sonundaki `.faq-list` bloğunda; blog yazılarında düz `<h3>`/`<p>`.

- **Sepete ekleyince TÜM ürün sayfaları `/sepet.html`'e gidiyor** (18 Aralık
  2026). Eskiden sayfadan sayfaya değişiyordu: halı ve ayakkabı hurcu bildirim
  gösterip sayfada kalıyordu, masa örtüsü yan panel açıyordu, alez "Sepete Git /
  Alışverişe Devam Et" penceresi çıkarıyordu, Diva ise zaten sepete gidiyordu.
  Yeni ürün sayfası açarken aynı davranışı koru. **`alez/index.html`'deki
  `hemenSatinAl` akışına dokunma**: `addToCart(true)` ile *sessiz* ekleyip
  `/odeme.html`'e gidiyor, sepete yönlendirme yalnızca `sessiz` değilken
  çalışıyor. Aynı şekilde `buyNow()` olan sayfalarda (halı, ayakkabı, Diva) o
  yol `/odeme.html`'e gitmeye devam ediyor.
- **`alez/index.html`'deki sayfaya özel `stickyCartBar` kaldırıldı.** `z-index:
  998` ile paylaşılan sabit satın alma çubuğunun (190) üstüne biniyor ve onu
  tamamen gizliyordu. İşlevi artık header'daki sepet ikonu + eklemeden sonra
  otomatik sepete gidiş karşılıyor. Aynı sayfadaki "Ürün Sepete Eklendi"
  penceresi de (artık hiç açılmadığı için) kaldırıldı. `.sticky-cart-bar` stili
  `alez/style.css`'te duruyor ama kullanılmıyor.

- **Mobil sabit satın alma çubuğu `sabit-satin.js` ile geliyor.** 8 ürün
  sayfasında (`alez/index`, `alez/fitted-alez`, 3 masa örtüsü, `diva-5-parca`,
  `ayakkabi-hurcu`, `hereke-hali`) ekranın altında fiyat + ana eylem duruyor.
  Sayfa tarafında **iki nitelik** yetiyor, başka kod gerekmiyor:
  `data-sabit-fiyat` fiyatın yazdığı elemana, `data-sabit-buton` sayfanın kendi
  satın alma butonuna. Üçüncü bir nitelik `data-sabit-etiket` buton metnini
  değiştiriyor (varsayılan "Sepete Ekle"; `fitted-alez` sepet butonu olmadığı
  için "Hemen Satın Al" kullanıyor).
- **Çubuk kendi sepet mantığını KURMUYOR**, tıklayınca sayfanın gerçek butonuna
  `click()` gönderiyor. Bilerek böyle: ebat/renk doğrulaması, sepet id'si, GA4 +
  Meta etkinlikleri ve toast tek yerde kalsın diye. Aynı işlemi çubukta tekrar
  yazmak her ürün sayfasında ikinci bir doğruluk kaynağı yaratırdı ve ikisi
  zamanla ayrışırdı. **Stok dışına alırken buraya dokunmak gerekmiyor**: gerçek
  buton gizlendiğinde çubuk da kendini gizliyor, yani `stok.js` yordamına beşinci
  bir adım eklenmedi.
- **Çubuğun stili JS'ten basılıyor, bir stylesheet'e yazılmıyor.** Ürün sayfaları
  üç ayrı stylesheet kullanıyor (kök `style.css`, `alez/style.css`,
  `masa-ortusu/urun/urun-detay.css`); aynı kuralları üçüne birden yazmak zamanla
  ayrışırdı. **WhatsApp balonunun yukarı kayması da aynı yerden** geliyor
  (`body.sabit-satin-var .whatsapp-float`), çünkü balonun `bottom` değeri de üç
  dosyada ayrı tanımlı.
- **Çerez banner'ı açıkken çubuk gösterilmiyor.** Banner da ekranın altında ve
  `z-index: 9998` ile çubuğun üstüne biniyor; ilk ziyarette ikisi üst üste
  yığılırdı. Ziyaretçi seçimini yapınca (`telaConsentChange`) çubuk beliriyor.
  Banner'ın id'sini (`telaCookieBanner`) veya `show` sınıfını değiştirirsen
  `sabit-satin.js` içindeki `cerezBanneriAcikMi()` de güncellenmeli.
- **Çubuktaki etiket "Fiyat", "Toplam" değil.** Çubuk sayfanın fiyat elemanını
  yansıtıyor, o da **birim** fiyat; adet 1'den büyükken "Toplam" yazmak yanlış
  olurdu. Adedi çubuğa taşımak istersen her sayfanın adet alanını okumak gerekir
  ve `fitted-alez`'de adet seçici yok.
- **Gerçek buton ekrandayken çubuk gizleniyor** (IntersectionObserver), aynı
  eylem iki kez görünmesin diye. Masaüstünde (>768px) çubuk hiç çizilmiyor.
- Açılışta tıklanınca GA4'e `sabit_satin_tiklandi` gidiyor (`value`, `eylem`).
  Yayma/kaldırma kararı bu veriyle verilecek — taksit kutusundaki
  `taksit_goruntule` ile aynı gerekçe.

- **Ürün sayfasında renk seçici varsa `.size-btn` sorgusu daraltılmalı.** Hereke
  halıda renk ve ebat butonları aynı `.size-btn` sınıfını paylaşıyor (aynı görünüm
  için). Seçimi temizlerken düz `.size-btn` sorgulanırsa ebat seçmek renk seçimini de
  siler ve müşteri hangi rengi seçtiğini göremez. Bu yüzden sorgular data niteliğiyle
  ayrıştırılmış: `[data-size]` ebat, `[data-color]` renk. Aynı desende yeni bir seçici
  eklersen (desen, dolgu vb.) aynı kuralı izle.
- **Renk/ebat seçimi sepet id'sine girmeli.** Halıda sepet satırı
  `hereke-hali-<renk>-<ebat>` biçiminde. İkisi de id'ye girmezse farklı seçimler
  `localStorage`'da birbirinin üzerine yazılır; müşteri iki ayrı renk sipariş
  ettiğini sanır, sepette tek satır görünür ve hangi rengi istediği kaybolur.
- **Ana sayfanın ilk ekranında bir ürün kartı var** (18 Aralık 2026). Slogan
  alanı kısaltıldı, `index.html` hero'suna `.hero-urun` kartı eklendi: görsel,
  ad, "başlayan fiyat" ve "İncele". Şu an **Jumbo Masa Örtüsü / 850 TL**.
  Seçim GA4 verisine dayanıyor: 90 günde 38 sepete eklemenin 26'sı (%68) bu
  ürün. (GA4 "en çok **satan**"ı söyleyemiyor — `purchase` olayına ürün listesi
  ancak 18 Aralık'ta eklendi, öncesinde ürün verisi yok; WhatsApp ve kapıda
  ödeme siparişleri de GA4'e hiç düşmüyor.)
- **Hero'daki fiyat ve ad ELLE senkron.** `index.html` ile
  `masa-ortusu/urun/jumbo-masa-ortusu.html` arasında bağ yok. Jumbo'nun en
  düşük fiyatı değişirse **üç yeri** güncelle: ürün sayfası, ana sayfa hero
  kartı, `llms.txt`. Kartı başka ürüne çevirirken görseli de değiştir —
  `masa-ortusu/images/jumbo/jumbo-hero-kart.webp` 4:3 oranında, kart için
  özel kırpılmış 880×660 bir türev (orijinal 1200×1067, 191 KB; kart sürümü
  50 KB). Yeni ürün için benzer bir türev üret, 191 KB'lık görseli ilk ekrana
  koyma.
- **Hero kartı ile WhatsApp balonu kısa ekranlarda çakışıyordu.** 375×667'de
  kartın alt köşesi tam balonun yerine denk geliyor ve balon "İncele" butonunun
  üstüne biniyordu. `script.js` sonundaki blok iki kutunun gerçekten kesişip
  kesişmediğine bakıp balonu gizliyor, kart ekrandan çıkınca geri getiriyor.
  **z-index ile çözülemez**: balon 999, sabit header 1000 — araya sığacak değer
  yok, kartı 1000 yapmak sayfa kaydırılırken kartı header'ın üstüne çıkarıyor.
  Medya sorgusu da yetmiyor, çünkü çakışma ekran *yüksekliğine* bağlı: 844
  piksellik telefonda hiç olmuyor. Kanal kaybı yok, hero'da zaten görünür bir
  "WhatsApp ile Sor" butonu var. Blok `.hero-urun` olmayan sayfalarda sessizce
  çıkıyor.
- **`.hero-content`'e padding verirken seçici `.hero .hero-content` olmalı.**
  `style.css` sonundaki `@media (max-width:480px) .container { padding: 0 16px }`
  daha sonra geldiği ve aynı özgüllükte olduğu için düz `.hero-content`i eziyor;
  üst boşluk sıfırlanıyor ve başlık sabit header'ın altında kalıyor. Hero
  `min-height:100vh` + dikey ortalama kullandığı sürece bu görünmüyordu, mobilde
  `min-height:auto` yapılınca ortaya çıktı.

- **Yasal sayfalar mevzuata göre düzenlendi** (Mesafeli Satış, Ön Bilgilendirme, Çerez,
  Gizlilik). Bu sayfaların metnini keyfi olarak sadeleştirme.
- **Görseller LCP için optimize edildi** (~1,2 MB tasarruf sağlandı). Yeni görsel
  eklerken boyut/lazy-loading dengesini bozma.
- Çerez banner'ı `cookie-banner.js` ile yönetiliyor.

## Kod tarzı

Framework yok, derleme yok. Mevcut dosyaların düzenine uy: sade HTML, sayfa içi
`<style>`/`<script>` yerine paylaşılan `script.js` ve `cart.js`, Türkçe içerik ve
Türkçe commit mesajları.
