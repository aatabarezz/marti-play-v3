# MARTI V1 ve V2 değerlendirme rubriği

Her sürümü aynı cihaz, tarayıcı, ekran boyutu ve çözünürlükte, aynı test sahneleriyle ayrı ayrı puanla. Her satıra **0–4** ver ve şu formülle hesapla: **ağırlık × puan ÷ 4**. Ağırlıklı puanları topla ve sonucu /100 olarak kaydet.

| Puan | Ölçüt |
|---:|---|
| 0 | Özellik yok veya ilgili test tamamlanamıyor. |
| 1 | Özellik görülüyor fakat temel davranış eksik veya ciddi hata var. |
| 2 | Temel davranış çalışıyor. Karşılaştırmada belirgin eksik veya tutarsızlık var. |
| 3 | Beklenen davranış tekrarlanabiliyor. Sınırlı sapmalar belgelenmiş. |
| 4 | Beklenen davranış tüm ilgili sahnelerde tutarlı ve ölçümle veya referansla doğrulanmış. |

Kanıt toplanmadıysa **ölçülmedi** yaz. Eksik satır varsa sonucu doğrulanmış toplam olarak verme. Kanıtı toplayıp özelliğin bulunmadığını doğruladıysan 0 ver.

## Ölçütler

| Alan | Puan | 4 puan için beklenen sonuç ve kanıt |
|---|---:|---|
| Kod kalitesi | 15 | Uçuş, hava, dünya ve trafik kodunun sorumlulukları anlaşılır. Birincil akışlar ve hata durumları test edilmiş. Yerel derleme tekrarlanabilir ve test paketi geçiyor. Konsol ve ağ kaydında oyunu etkileyen hata yok. Kanıt olarak test çıktısı ve kod inceleme notu ekle. |
| Kullanıcı arayüzü ve deneyimi | 15 | İlk kez oynayan üç kişinin üçü de yardım almadan 30 saniye içinde uçar, yön ve irtifa değiştirir, sürümü değiştirir ve yeniden başlatır. Dar ekran ve masaüstünde okunaklı etiketler, klavye veya dokunma kontrolleri ve ses durumu doğrulanır. Görev tamamlama süresini ve hataları kaydet. |
| Oynama performansı | 20 | Yoğun uçuşlarda referans masaüstünde medyan ≥55 FPS ve en yavaş %1 ortalaması ≥35 FPS. Referans mobilde medyan ≥30 FPS ve en yavaş %1 ortalaması ≥22 FPS. Aşağıdaki performans kademelerini kullan. |
| Tarihî modeller ve detay | 18 | Ayasofya, Sultanahmet, Topkapı ve Haydarpaşa garı ile iskelesi eş açılı referanslarda ayırt ediliyor. Yakın uçuşta çatı ve kubbeler, cephe, pencere ritmi, önemli kule ve minareler okunuyor. Her yapı için uzaktan silüet ve yakın cephe görüntüsü kaydet. Kapalıçarşı, Mısır Çarşısı, Yeni Cami, Beylerbeyi Sarayı ve iki hisardan en az üçünü ek örnek olarak denetle. |
| Harita ve konumlar | 14 | Kıyı, yokuşlar, iskeleler ve anıtlar doğru göreli konumda. En az 10 sabit nokta için referans yatay konum hatasının medyanı ≤20 m ve azamisi ≤50 m. En az 5 açık arazi noktasında bağımsız yükselti referansına göre mutlak hatanın medyanı ≤10 m ve azamisi ≤25 m. Vapurlar kıyıyı kesmeden doğru iskeleye yanaşıyor ve aynı konumda bekliyor. Harita karşılaştırması ve hata tablosu ekle. |
| Rüzgâr | 3 | Rüzgâr yönü ve şiddeti uçuşu beklenen yönde etkiliyor. Ani esinti kuvvet ve sesle birlikte geliyor. Zaman kaydında sert rüzgâr olayları 1–3 dakika aralıkla, kısa esintiler 15–25 saniye aralıkla görülüyor ve kısa esintiler 3–5 saniye sürüyor. Durgun, karşı ve yanal rüzgâr koşullarını aynı rotada karşılaştır. |
| Deniz | 3 | Dalga yönü ve köpük rüzgârla uyumlu. Boğaz yüzey akıntısının kuzeyden güneye baskın yönü deniz hareketinde okunuyor. Durgun ve kuvvetli rüzgârda aynı alçak uçuşu kaydet. |
| Gündüz ve güneş | 2 | İstanbul yerel saatinde sabah, öğle ve gün batımında güneş yönü ile yüksekliği astronomik referansla uyumlu. Gölgeler ilgili yönde ve gökyüzü geçişleri tutarlı. Üç zaman damgalı kare kaydet. |
| Gece ve ay | 2 | Ayın konumu, evresi ve doğup batması astronomik referansla uyumlu. İki ayrı tarih ve saatte ayı ve gece aydınlatmasını kontrol et. |
| Bulutlar | 2 | Açık, parçalı ve kapalı hava sahnelerinde bulutluluk farkı okunuyor. Seçili hava verisiyle örtüşüyor ve uçuş boyunca tutarlı kalıyor. Üç koşulu aynı görüş açısında kaydet. |
| Sis ve sis düdükleri | 3 | Sis görüş mesafesini kademeli azaltıyor. Düşük görüşte yakındaki vapurun düdüğü yön ve uzaklıkla duyulur hâle geliyor. Açık hava ve sis koşullarında aynı sesli geçişi kaydet. |
| İstanbul silüeti | 3 | Denizden en az üç bakışta kıyılar, tepeler ve belirgin yapı kümeleri doğru sırada seçiliyor. Uzak kent kütlesi görünür ve sahne sınırında aniden kesilmiyor. Eş açılı panorama karşılaştırması ekle. |
| **Toplam** | **100** | |

## Tekrarlanabilir test rotaları

| Sahne | Kontrol |
|---|---|
| Sarayburnu → Tarihî Yarımada | Denizden Ayasofya, Sultanahmet ve Topkapı silüetleri, ardından yakın çatı ve cephe geçişi. Gündüz ve gece aynı bakışlar. |
| Kadıköy → Haydarpaşa | Gar ve tarihî iskele ayrı seçiliyor. Kıyı hattı ve yakın bina detayları görülebiliyor. |
| Karaköy → Eminönü | Vapurun iskeleye paralel duruşu, düşük hız, 600 saniye bekleme ve hareketin yeniden başlaması. Açık hava ve düşük görüşte birer geçiş. |
| Üsküdar → Beşiktaş | İki kıyı, şehir silüeti, yanal rüzgâr ve deniz tepkisi. Aynı sahnenin sakin ve kuvvetli rüzgâr kayıtları. |

## FPS ölçümü

Her cihazda yoğun Tarihî Yarımada geçişi ve vapur trafiği görülen alçak uçuş için 15 saniye ısınma sonrası 60 saniye kare süresi kaydet. Her sahneyi üç kez tekrarla. Sahne başına üç koşunun medyan değerlerini kullan ve en düşük sahne puanını al. Kare sürelerinden medyan FPS ve en yavaş %1 kare süresinin ortalamasına karşılık gelen FPS’yi hesapla. Cihaz, GPU, işletim sistemi, tarayıcı, çözünürlük, yenileme hızı ve hava koşulunu belirt.

| FPS puanı | Masaüstü medyan / en yavaş %1 | Mobil medyan / en yavaş %1 |
|---:|---|---|
| 4 | ≥55 / ≥35 | ≥30 / ≥22 |
| 3 | ≥45 / ≥28 | ≥26 / ≥18 |
| 2 | ≥30 / ≥20 | ≥20 / ≥14 |
| 1 | Uçuş tamamlanıyor, 2 puan eşiği karşılanmıyor | Uçuş tamamlanıyor, 2 puan eşiği karşılanmıyor |
| 0 | Uçuş performans nedeniyle tamamlanamıyor | Uçuş performans nedeniyle tamamlanamıyor |

FPS puanını iki cihazdan düşük olanı belirler. V1 ve V2 için her satıra ham puan, ağırlıklı puan, kanıt bağlantısı ve varsa tek cümlelik fark notu ekle.

## Puan kayıt tablosu

V1 ve V2 sütunlarına 0–4 gir. Kanıt sütununda ölçümü veya referans görüntüsünü ve iki sürüm arasındaki gözlemi kaydet.

| Ölçüt | Ağırlık | V1 | V2 | Kanıt ve fark |
|---|---:|---:|---:|---|
| Kod kalitesi | 15 | | | |
| Arayüz ve deneyim | 15 | | | |
| FPS | 20 | | | |
| Tarihî modeller | 18 | | | |
| Harita ve konumlar | 14 | | | |
| Rüzgâr | 3 | | | |
| Deniz | 3 | | | |
| Güneş | 2 | | | |
| Ay | 2 | | | |
| Bulutlar | 2 | | | |
| Sis ve sis düdükleri | 3 | | | |
| İstanbul silüeti | 3 | | | |
| **Ağırlıklı toplam** | **100** | | | |
