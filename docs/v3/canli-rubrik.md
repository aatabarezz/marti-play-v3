# MARTI V1, V2 ve V3 canlı karşılaştırması

13 Aralık 2026 TSİ. Oyun sürümleri V1 `9042e9b`, V2 `56d6551` motoru (`584c854` yayın dalı), V3 `1b5f766` ve V3 dünya paketi `34d892c4d5601195`. [V1](https://aatabarezz.github.io/marti-play/) · [V2](https://aatabarezz.github.io/marti-play-v2/) · [V3](https://aatabarezz.github.io/marti-play-v3/) · [Rubrik ölçütleri](rubrik-olcutleri.md)

## Üç sürüm tek tabloda

V2, V1 üzerine geliştirildi. V3 de V2 üzerine geliştirildi. Lite, Medium ve Ultra sütunları proje sahibinin belirttiği Codex ayarlarını gösterir. Birikimli satırlar V1, V1 + V2 ve V1 + V2 + V3 toplamlarını gösterir. FPS ve rubrik değerleri her sürümün kendi yayınına aittir. FPS biçimi **medyan / en yavaş %1**.

| Ölçüm | V1 Lite | V2 Medium | V3 Ultra |
|---|---:|---:|---:|
| Geliştirme süresi · sürüm bazında | 17 dk 03 sn | 2 sa 44 dk 14 sn | 55 dk 39 sn |
| Model token’ı · sürüm bazında | 36.517.627 | 311.653.894 | 190.201.155 |
| Tahmini Standard API maliyeti · sürüm bazında | 5,43 USD | 67,57 USD | 42,16 USD |
| Tahmini Ultrafast API maliyeti · sürüm bazında | 16,28 USD | 202,70 USD | 126,48 USD |
| Geliştirme süresi · birikimli | 17 dk 03 sn | 3 sa 1 dk 17 sn | 3 sa 56 dk 56 sn |
| Model token’ı · birikimli | 36.517.627 | 348.171.521 | 538.372.676 |
| Tahmini Standard API maliyeti · birikimli | 5,43 USD | 72,99 USD | 115,15 USD |
| Tahmini Ultrafast API maliyeti · birikimli | 16,28 USD | 218,98 USD | 345,46 USD |
| Sarayburnu FPS | 62,5 / 58,0 | 62,5 / 58,0 | 62,5 / 58,0 |
| Karaköy FPS | 62,5 / 54,2 | 62,5 / 62,5 | 62,5 / 58,0 |
| Rubrik ara toplamı | 32,50 / 80 | 53,50 / 80 | 58,75 / 80 |

### Geliştirme kayıtlarının kapsamı

- **V1 Lite** — 15.02.42–15.48.41 TSİ, prototipten ilk canlı doğrulamaya kadar iki sohbette 9 tamamlanmış tur ve 271 benzersiz model isteği. [Daha erken V1 kaynak kaydı](https://github.com/aatabarezz/marti/blob/0f72769/README.md#development-log)
- **V2 Medium** — 16.02.10–21.20.00 TSİ, ilk V2 talebinden son canlı Karaköy kontrolüne kadar 25 tamamlanmış tur ve 1.319 benzersiz model isteği. İlk tur ortak V1/V2 yayın çalışmasını içerir ve V2 sütununa dahil edilmiştir. [Daha erken V2 yayın kaydı](https://github.com/aatabarezz/marti-play-v2/blob/584c854/README.md#v2-geli%C5%9Ftirme-kayd%C4%B1)
- **V3 Ultra** — 21.41.44–23.02.29 TSİ, V3 başlangıcından resmî sayfanın canlı doğrulamasına kadar 5 ana tur. 626 model isteği ve token toplamı, paralel çalışan yardımcı ajanları da kapsar. [V3 geliştirme kaydı ve Ultrafast hesabı](gelistirme-kaydi.md)

Süreler ana sohbetlerde tamamlanan turların toplamıdır. Token toplamları önbellekten okunan girdiyi içerir. Standard satırı üç sürüm için aynı GPT‑6.2 Sol tarifesini kullanır. İşlem modu satırı, V1, V2 ve V3’ün ana sohbetlerinde ve V3’ün yardımcı ajanlarında kayıtlı Ultrafast ayarını esas alır. 13 Aralık 2026’da geçerli 3× katsayısı yuvarlanmamış tutarlara uygulandı. Birikimli süreler ve maliyetler de yuvarlanmadan önce toplandı. İstek kayıtları uygulanan faturalama kademesini göstermiyor. Tutarlar tahmini API karşılıklarıdır. Codex faturası, araç ve barındırma giderleri kapsam dışındadır. Sürümler farklı kapsam ve sürelerde geliştirildi. [OpenAI model fiyatları](https://developers.openai.com/api/docs/models/gpt-6.2-sol)

## Canlı masaüstü FPS

Aynı Apple M1 Mac, macOS 14.7.6, Chrome 158, ANGLE Metal, 1280 × 800 ve DPR 1. Aynı kamera rotası ve simülasyon saatiyle çalıştırıldı. V2/V3’te **Gündüz**, V1’de varsayılan gündüz kullanıldı. Her rota ve sürüm için 10 saniye ısınma, ardından üç ayrı 20 saniye kayıt. Yukarıdaki tabloda her FPS hücresi üç koşunun medyan FPS ve en yavaş %1 FPS sonuçlarının ayrı ayrı ortancasını gösterir. Test kamera ve zaman ölçümü yalnızca Chrome oturumuna eklendi. En yavaş %1 FPS, o gruptaki kare sürelerinin ortalamasının tersidir.

Ölçüm oturumlarında tarayıcı veya HTTP hatası kaydedilmedi. [Ham FPS, çizim ve üçgen sayıları](canli-fps.json) · [Ölçüm betiği](replay-fps.cjs)

Tam FPS kademesi ayrıca 15 saniye ısınmayla üç 60 saniyelik koşu ve fiziksel mobil cihaz gerektirir. Bu masaüstü serisi kısa karşılaştırmadır. 100 üzerinden doğrulanmış toplam açık.

## Rubrik puanları

Hücreler **ham 0–4 / ağırlıklı puan** biçiminde. V1 ve V2’nin FPS dışındaki puanları önceki canlı rubrikten devralındı. V3 değerlendirmesi eş rota kareleri, yakın model kanıtı ve canlı deniz ve gece kontrolleriyle güncellendi. Bu değerlendirme model detayında görsel yargı içerir.

| Ölçüt | Ağırlık | V1 | V2 | V3 | Dayanak |
|---|---:|---:|---:|---:|---|
| Kod kalitesi | 15 | 2 / 7,5 | 3 / 11,25 | 3 / 11,25 | V3’te 26 yerel regresyon testi ve canlı deniz/gece doğrulaması var. Eş kapsamlı kaynak denetimi eksik. |
| Arayüz ve deneyim | 15 | 3 / 11,25 | 3 / 11,25 | 3 / 11,25 | Üç sürümün menüleri ve uçuş arayüzü açıldı. Üç yeni oyuncu çalışması yapılmadı. |
| Oynama performansı | 20 | Açık | Açık | Açık | Bu turdaki kısa masaüstü ölçümü yukarıda. Fiziksel mobil ve tam süreli seri açık. |
| Tarihî modeller ve detay | 18 | 1 / 4,5 | 2 / 9 | 3 / 13,5 | V3’te Galata’nın yakın Blender modeli ile Balat ve Zeyrek’in çatı ve cephe dokusu daha okunur. Topkapı ve Haydarpaşa dahil bütün odak yapılar için eş açılı dış referans kontrolü tamamlanmadı. |
| Harita ve konumlar | 14 | 2 / 7 | 3 / 10,5 | 3 / 10,5 | V3, 66.737 bina planı ve 16.427 OSM yol çizgisi işliyor. Bağımsız yatay ve dikey hata seti tamamlanmadı. |
| Rüzgâr | 3 | 0 / 0 | 3 / 2,25 | 3 / 2,25 | V2/V3 rüzgâr yönü, sert rüzgâr, esinti ve uçuş tepkisine sahip. V3 deniz tepkisini geliştiriyor. |
| Deniz | 3 | 1 / 0,75 | 2 / 1,5 | 3 / 2,25 | V3’te aynı sahnede 18→48 m baskın dalga boyu ve dalgayla birlikte yükselme, baş-kıç vurma ve yalpa görüldü. Dalga ve akıntı simülasyon. |
| Gündüz ve güneş | 2 | 0 / 0 | 3 / 1,5 | 3 / 1,5 | Önceki astronomi ve gündüz doğrulamaları korunuyor. Aynı kapsamda yeni referans serisi yok. |
| Gece ve ay | 2 | 0 / 0 | 3 / 1,5 | 3 / 1,5 | Kruvaziyer gece ışıkları canlı kontrol edildi. Ay için iki tarihli referans serisi tamamlanmadı. |
| Bulutlar | 2 | 0 / 0 | 2 / 1 | 2 / 1 | Görsel hava senaryoları var. Nicel dış gözlem karşılaştırması eksik. |
| Sis ve sis düdükleri | 3 | 1 / 0,75 | 2 / 1,5 | 2 / 1,5 | Sis görüşü düşürüyor. Yönlü sis düdüğü için tamamlanmış kanıt yok. |
| İstanbul silüeti | 3 | 1 / 0,75 | 3 / 2,25 | 3 / 2,25 | V3’te yakın şehir dokusu artıyor. Üç referans panoraması ve sıra doğrulaması tamamlanmadı. |
| **Puanlanan ara toplam** | **80** | **32,5** | **53,5** | **58,75** | FPS’nin 20 ağırlık puanı açık. |

V3, V2’ye göre bu ara toplamda **5,25 puan** önde. Artışın **4,50 puanı** model detayından, **0,75 puanı** deniz davranışından geliyor. [V1–V2 önceki canlı rubriği](https://github.com/aatabarezz/marti-play-v2/blob/main/docs/v2/rubric-iskele.md) · [V3 canlı deniz, yanaşma ve gece ölçümleri](deniz-ve-gece.json)

## Eş rota görüntüleri

| Rota | V1 | V2 | V3 |
|---|---|---|---|
| Sarayburnu | [Aç](screenshots/v1-sarayburnu.png) | [Aç](screenshots/v2-sarayburnu.png) | [Aç](screenshots/v3-sarayburnu.png) |
| Karaköy | [Aç](screenshots/v1-karakoy.png) | [Aç](screenshots/v2-karakoy.png) | [Aç](screenshots/v3-karakoy.png) |

[V3 Barış Manço gündüz](screenshots/baris-manco-gunduz.png) · [V3 Barış Manço sert rüzgâr](screenshots/baris-manco-sert-ruzgar.png) · [V3 Galataport gece](screenshots/galataport-kruvaziyer-gece.png) · [V3 Galata yakın model, yerel doğrulama](screenshots/galata-kulesi.png) · [V3 Balat, yerel doğrulama](screenshots/balat-sokak.png) · [V3 Zeyrek, yerel doğrulama](screenshots/zeyrek-sokak.png)
