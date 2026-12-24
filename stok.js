/* ===== Stokta olmayan ürünler — TEK LİSTE =====

   Buradaki id'ler ödeme sayfasında sepetten otomatik çıkarılır.

   Neden gerekli: ürün sayfasındaki satın alma butonlarını kaldırmak, o ürünü
   DAHA ÖNCE sepete eklemiş birinin sepetinden silmiyor — sepet localStorage'da
   duruyor. O kişi doğrudan /odeme.html'e gidip stokta olmayan ürünün parasını
   ödeyebilir; sonra iade, komisyon kaybı ve özür gerekir. Bu liste o deliği
   kapatıyor.

   Bir ürün tükendiğinde dört yeri BİRLİKTE güncelle, yarısı yapılırsa sayfa
   yalan söyler:
     1. id'yi aşağıdaki listeye ekle
     2. Ürün sayfasındaki satın alma butonlarını "Gelince Haber Ver"e çevir
        (WhatsApp'a giden link) ve adet seçiciyi gizle
     3. JSON-LD'deki "availability" değerini OutOfStock yap
     4. "Stokta var" rozetini "Şu an stokta yok" haline getir

   Stok geri gelince aynı dördünü ters yönde uygula. Örnek olarak bakılacak
   commit: bdd3fa1 (stok dışına alma) ve onu geri alan commit.

   Bkz. CLAUDE.md > Dikkat edilecekler.
*/
window.STOKTA_OLMAYAN = [
  // Hereke halinin KREM rengi tukendi (24 Aralik 2026). Yesil satista.
  // Sonu * olan girdi on-ek olarak eslesir: krem'in 12 ebadinin hepsini
  // tek satirla kapsiyor (hereke-hali-krem-80x150, -120x180, ...).
  'hereke-hali-krem-*'
];

window.stoktaYokMu = function (id) {
  var liste = window.STOKTA_OLMAYAN || [];
  for (var i = 0; i < liste.length; i++) {
    var girdi = liste[i];
    if (girdi.charAt(girdi.length - 1) === '*') {
      // On-ek eslesmesi: bir urunun tek bir RENGI veya ebat grubu tukendiginde
      // her varyanti tek tek yazmak gerekmesin diye. 'hereke-hali-krem-*'
      // girdisi 'hereke-hali-krem-80x150'i yakalar, 'hereke-hali-yesil-80x150'i
      // yakalamaz.
      if (id.indexOf(girdi.slice(0, -1)) === 0) return true;
    } else if (id === girdi) {
      return true;
    }
  }
  return false;
};
