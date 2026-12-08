/* ===== Stokta olmayan ürünler — TEK LİSTE =====

   Buradaki id'ler ödeme sayfasında sepetten otomatik çıkarılır.

   Neden gerekli: ürün sayfasındaki satın alma butonlarını kaldırmak, o ürünü
   DAHA ÖNCE sepete eklemiş birinin sepetinden silmiyor — sepet localStorage'da
   duruyor. O kişi doğrudan /odeme.html'e gidip stokta olmayan ürünün parasını
   ödeyebilir; sonra iade, komisyon kaybı ve özür gerekir. Bu liste o deliği
   kapatıyor.

   Liste şu an BOŞ (8 Aralık 2026: ayakkabi-hurcu stoğa girdi). Mekanizma yerinde
   duruyor — bir ürün tükendiğinde dört yeri BİRLİKTE güncelle, yarısı yapılırsa
   sayfa yalan söyler:
     1. id'yi aşağıdaki listeye ekle
     2. Ürün sayfasındaki satın alma butonlarını "Gelince Haber Ver"e çevir
        (WhatsApp'a giden link) ve adet seçiciyi gizle
     3. JSON-LD'deki "availability" değerini OutOfStock yap
     4. "Stokta var" rozetini "Şu an stokta yok" haline getir

   Stok geri gelince aynı dördünü ters yönde uygula. Örnek olarak bakılacak
   commit: bdd3fa1 (stok dışına alma) ve onu geri alan commit.

   Bkz. CLAUDE.md > Dikkat edilecekler.
*/
window.STOKTA_OLMAYAN = [];

window.stoktaYokMu = function (id) {
  return (window.STOKTA_OLMAYAN || []).indexOf(id) > -1;
};
