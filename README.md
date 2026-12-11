# AÖF Çalışma Koçu

Açıköğretim ve diğer çoktan seçmeli sınavlar için tarayıcıda çalışan bir deneme ve çalışma planı aracı. Her soruda seçeneğini ve güven düzeyini kaydeder. Çözümden sonra puanını hesaplar, emin olup yanıldığın soruları ve öncelikli üniteleri gösterir.

## Kullanım

1. **Soruları yükle.** Soru metnini yapıştır, UTF-8 kodlu bir `.txt` dosyası seç veya 10 özgün soru için **Örnek yükle** düğmesini kullan. Soru başlıkları `1.`, `1)` veya `Soru 1:`, seçenekler `A)` veya `A.` biçiminde olabilir. Soru başına 2–5 seçenek desteklenir.
2. **Anahtarı ve ayarları gir.** `1-C 2-A`, `1.C`, `1) C` ve soru sırasıyla verilen bitişik `CA…` biçimleri desteklenir. `İPTAL`, `X` veya `*` iptali belirtir. İstersen `1-4: Temel kavramlar` biçiminde üniteleri yaz. Eşlemesiz sorular Genel ünitesine girer. Sınavın yanlış götürme kuralını seç ve **Metni incele** ile uyarıları kontrol et.
3. **Çöz.** Seçeneğini ve güven düzeyini işaretle ya da **Boş bırak** düğmesini kullan. Çözümü bitirince cevap anahtarı görünür.
4. **Sonucunu değerlendir.** Puan, net, güven tablosu ve ünite önceliklerini incele. Sınav tarihi ve günlük süreyi girerek plan oluştur; yaklaşan AÖF sınavları (2026-2027 akademik takvimi) tek tıkla seçilebilir, tarihi yine resmi takvimden kontrol et. **Yanlışlarımı tekrar çöz** yanlışları, boşları ve tahminle doğru yanıtlanan soruları ayrı bir denemeye taşır. Sonucu Markdown olarak kopyalayabilir veya yazdırabilirsin.
5. **İstersen Claude ile çalış.** İlgili yanlış soruları seç ve istemi hazırla. Claude bağlantısını açman veya istemi Claude’a yapıştırman seçili soru içeriğini ve yanıt bilgilerini Claude ile paylaşır. İstem, Claude’dan önce akıl yürütmeni sormasını, sonraki yanıtta kavramı açıklamasını ve şüpheli bilgileri kitaptan doğrulamaya yönlendirmesini ister. Claude’un ürettiği JSON’u sonuç ekranında inceleyebilirsin.

## Denemeyi paylaş

Yükleme ekranında **Denemeyi paylaş** düğmesine bas. Tarayıcının paylaşım menüsünü kullan veya kopyalanan bağlantıyı çalışma arkadaşına gönder. Arkadaşın bağlantıyı açınca taslak yükleme ekranına gelir. Alanları kontrol edip **Çözmeye başla** düğmesine basabilir.

Bağlantı yalnızca soru metnini, cevap anahtarını, ünite eşlemesini ve yanlış götürme kuralını taşır. Çözüm cevapların, güven işaretlerin ve sonuçların bağlantıya girmez. Deneme bağlantının `#` bölümünde saklanır ve site sunucusuna gönderilmez. Bağlantıyı alan kişi cevap anahtarını da görebilir.

Bazı mesajlaşma uygulamaları uzun bağlantıları kesebilir. Gerekirse soru metnini `.txt` olarak gönder. Paylaşım biçimi açılmış veride yaklaşık 200 KB ile sınırlıdır ve tarayıcıda `deflate-raw` desteği gerektirir.

## Veri ve kapsam

Kendi eriştiğin materyali kullan. Araç metni yalnızca tarayıcında işler ve otomatik olarak dışarı göndermez. Soru metinleri, cevaplar ve ayarlar bu tarayıcının yerel depolamasında tutulur. **Verilerimi sil** düğmesi uygulamanın oturum kaydını temizler. Çevrimdışı kullanım için ilk başarılı ziyarette uygulama dosyaları önbelleğe alınır.

PDF’yi önce metin olarak kopyala. OCR hataları, iki sütunun birbirine geçmesi ve tanınmayan sayfa üstbilgileri elle düzeltme gerektirebilir. Çok uzun Claude istemlerinde soru sayısı azaltılır. Uzun bağlantılarda istemi kopyalayarak kullanabilirsin. Çalışma planı en fazla 14 çalışma oturumu içerir. Yanlış götürme kuralına göre puan negatif olabilir.

## Gerekli bilgiler

- Yayın dizini `docs/`. GitHub Pages’de kaynak olarak bu dizini seç. Yerel deneme için dizini bir statik HTTP sunucusundan sun. PWA için HTTPS veya localhost kullan.
- Kurulum veya derleme gerekmez. Testleri Node.js 22 ve üzeriyle `npm test` ya da `node --test` komutuyla çalıştır.
- Saf ES modülleri `docs/lib/` altında. Çevrimdışı kullanılacak bir dosya eklendiğinde `docs/sw.js` listesini ve sürümünü güncelle.
- Lisans MIT. Telif sahibi Orkestra katkıcıları.
