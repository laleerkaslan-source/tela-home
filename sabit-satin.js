/* ===========================================================================
   Sabit satin alma cubugu — mobilde ekranin altinda fiyat + ana eylem.

   NEDEN AYRI BIR DOSYA VE KENDI STILINI BASIYOR:
   Urun sayfalari uc ayri stylesheet kullaniyor (kok style.css, alez/style.css,
   masa-ortusu/urun/urun-detay.css). Ayni kurallari ucune birden yazmak zamanla
   birbirinden ayrisir; cubuk JS ile cizildigi icin stilini de kendisi basiyor,
   tek kaynak kaliyor.

   SAYFA TARAFINDA IKI NITELIK YETIYOR:
     data-sabit-fiyat   -> fiyatin yazdigi eleman (varyant degisince guncellenen)
     data-sabit-buton   -> sayfanin KENDI satin alma butonu
     data-sabit-etiket  -> (istege bagli) cubuktaki buton metni, varsayilan "Sepete Ekle"

   CUBUK KENDI MANTIGINI KURMAZ. Tiklayinca sayfanin gercek butonuna click
   gonderir. Bu bilerek boyle: ebat/renk dogrulamasi, sepet id'si, GA4 ve Meta
   etkinlikleri, toast ve stok kontrolu tek yerde kalsin diye. Ayni islemi burada
   tekrar yazmak, her urun sayfasinda ikinci bir dogruluk kaynagi yaratirdi.

   STOK: gercek buton gizlendiginde (stok.js dort adimli yordami) cubuk da
   kendini gizler. Yani stok disina alirken BURAYA DOKUNMAK GEREKMIYOR — besinci
   bir adim eklenmis olmuyor.
   =========================================================================== */
(function () {
  'use strict';

  var fiyatEl = document.querySelector('[data-sabit-fiyat]');
  var gercekBtn = document.querySelector('[data-sabit-buton]');
  if (!fiyatEl || !gercekBtn) return;

  var YUKSEKLIK = 68;               // cubugun yaklasik yuksekligi (px)
  var mobil = window.matchMedia('(max-width: 768px)');

  /* ---------- stil ---------- */
  var stil = document.createElement('style');
  stil.textContent = [
    '.sabit-satin{position:fixed;left:0;right:0;bottom:0;z-index:190;',
    '  display:none;align-items:center;justify-content:space-between;gap:12px;',
    '  padding:10px 14px;padding-bottom:calc(10px + env(safe-area-inset-bottom,0px));',
    '  background:rgba(255,255,255,.97);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);',
    '  border-top:1px solid rgba(0,0,0,.08);box-shadow:0 -4px 20px rgba(0,0,0,.09);',
    '  transform:translateY(110%);transition:transform .28s ease;}',
    '.sabit-satin-fiyat{display:flex;flex-direction:column;line-height:1.15;min-width:0;}',
    '.sabit-satin-not{font-size:.68rem;letter-spacing:.04em;text-transform:uppercase;color:#7A7067;}',
    '.sabit-satin-tutar{font-size:1.18rem;font-weight:700;color:#2D2A26;white-space:nowrap;}',
    '.sabit-satin-btn{flex:0 0 auto;border:none;cursor:pointer;',
    '  background:var(--brown,#8B7355);color:#fff;font-weight:700;font-size:.95rem;',
    '  font-family:inherit;padding:13px 24px;border-radius:50px;',
    '  display:inline-flex;align-items:center;gap:8px;',
    '  box-shadow:0 3px 12px rgba(139,111,90,.35);}',
    '.sabit-satin-btn:active{transform:scale(.97);}',
    '@media (max-width:768px){',
    '  .sabit-satin{display:flex;}',
    '  .sabit-satin.acik{transform:translateY(0);}',
    /* Cubuk sayfanin dibini orttugu icin govdeye bosluk birakiliyor; yoksa
       footer'in son satiri cubugun altinda kaliyor. */
    '  body.sabit-satin-var{padding-bottom:' + YUKSEKLIK + 'px;}',
    /* WhatsApp balonu cubugun USTUNE tasiniyor. Kendi stili uc ayri dosyada
       tanimli; buradaki secici daha ozgul oldugu icin hepsini geceriyor. */
    '  body.sabit-satin-var .whatsapp-float{bottom:calc(' + YUKSEKLIK + 'px + 14px);}',
    '}',
    '@media (prefers-reduced-motion:reduce){.sabit-satin{transition:none;}}'
  ].join('');
  document.head.appendChild(stil);

  /* ---------- cubuk ---------- */
  // Not: cubuk sayfanin fiyat elemanini yansitiyor, o da BIRIM fiyat.
  // Bu yuzden etiket "Fiyat"; "Toplam" yazilsa adet 1'den buyukken yanlis olurdu.
  var etiket = gercekBtn.getAttribute('data-sabit-etiket') || 'Sepete Ekle';
  var cubuk = document.createElement('div');
  cubuk.className = 'sabit-satin';
  cubuk.innerHTML =
    '<div class="sabit-satin-fiyat">' +
      '<span class="sabit-satin-not">Fiyat</span>' +
      '<strong class="sabit-satin-tutar"></strong>' +
    '</div>' +
    '<button type="button" class="sabit-satin-btn">' +
      '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
      'stroke-width="2" aria-hidden="true"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/>' +
      '<path d="M1 1h4l2.68 13.39a2 2 0 002 1.61h9.72a2 2 0 002-1.61L23 6H6"/></svg>' +
      '<span class="sabit-satin-btn-metin"></span>' +
    '</button>';
  cubuk.querySelector('.sabit-satin-btn-metin').textContent = etiket;
  document.body.appendChild(cubuk);

  var tutarEl = cubuk.querySelector('.sabit-satin-tutar');
  var yeniBtn = cubuk.querySelector('.sabit-satin-btn');

  /* ---------- fiyati yansit ---------- */
  function fiyatiYansit() {
    tutarEl.textContent = (fiyatEl.textContent || '').trim();
  }
  fiyatiYansit();
  // Varyant degisince sayfa fiyat elemanini guncelliyor; cubuk onu izliyor.
  // Fiyat hesabini burada tekrarlamak, iki ayri dogruluk kaynagi yaratirdi.
  new MutationObserver(fiyatiYansit).observe(fiyatEl, {
    childList: true, characterData: true, subtree: true
  });

  /* ---------- gorunurluk ---------- */
  var btnEkranda = false;

  function gercekBtnGizliMi() {
    // Stok disi birakilan urunde sayfa gercek butonu gizliyor.
    return gercekBtn.offsetParent === null && getComputedStyle(gercekBtn).position !== 'fixed';
  }

  // Cerez banner'i da ekranin altinda duruyor (z-index 9998) ve ilk ziyarette
  // cubugun tam ustune biniyor. Ikisini ust uste yigmak yerine, ziyaretci
  // secimini yapana kadar cubuk bekliyor. Banner DOM'da kaliyor, yalnizca
  // 'show' sinifini kaybediyor (bkz. cookie-banner.js telaCookieSave).
  function cerezBanneriAcikMi() {
    var b = document.getElementById('telaCookieBanner');
    return !!(b && b.classList.contains('show'));
  }

  function tazele() {
    var varMi = mobil.matches && !gercekBtnGizliMi() && !cerezBanneriAcikMi();
    // Govde sinifi cubugun VARLIGINI anlatiyor, anlik gorunurlugunu degil:
    // WhatsApp balonu her kaydirmada zipladamasin diye sabit duruyor.
    document.body.classList.toggle('sabit-satin-var', varMi);
    var goster = varMi && !btnEkranda;
    cubuk.classList.toggle('acik', goster);
    cubuk.setAttribute('aria-hidden', goster ? 'false' : 'true');
  }

  // Gercek buton ekrandayken cubugu gizle — ayni eylem iki kez gorunmesin.
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (girisler) {
      btnEkranda = girisler[0].isIntersecting;
      tazele();
    }, { threshold: 0.1 }).observe(gercekBtn);
  }

  if (mobil.addEventListener) mobil.addEventListener('change', tazele);
  else if (mobil.addListener) mobil.addListener(tazele);

  // Banner gec monte ediliyor (200 ms gecikmeli) ve secim yapilinca kayboluyor;
  // iki anda da cubugun durumu yeniden hesaplanmali.
  document.addEventListener('telaConsentChange', tazele);
  new MutationObserver(tazele).observe(document.body, { childList: true });

  tazele();

  /* ---------- eylem ---------- */
  yeniBtn.addEventListener('click', function () {
    // Olcum: cubugun satisa katkisi var mi? Yayilma karari bu veriyle verilecek
    // (taksit kutusundaki taksit_goruntule ile ayni gerekce).
    if (typeof gtag === 'function') {
      var sayi = parseInt((tutarEl.textContent || '').replace(/[^\d]/g, ''), 10);
      gtag('event', 'sabit_satin_tiklandi', {
        currency: 'TRY',
        value: isNaN(sayi) ? 0 : sayi,
        eylem: etiket
      });
    }
    gercekBtn.click();
  });
})();
