# MARTI V3 geliştirme kaydı

Kapsam, ayrı V3 çalışma alanının açılmasından resmî GitHub Pages adresindeki 503’ün giderilmesine ve canlı doğrulamaya kadar tamamlanan çalışmadır. 13 Aralık 2026, 21.41.44–23.02.29 TSİ. Üç sürümlü son FPS karşılaştırması ve dokümantasyon turu bu hesaba dahil değildir.

| Ölçüm | Kayıt |
|---|---:|
| Ana sohbetin tamamlanan 5 turunun toplam süresi | **55 dk 39 sn** |
| Takvimde geçen süre | 1 sa 20 dk 44 sn |
| Yardımcı ajanlar | 7 ajan, 8 tur |
| Model istekleri | 626 |
| Toplam token | **190.201.155** |
| Önbellekten okunan girdi | 187.386.496 |
| Önbelleksiz girdi | 2.634.710 |
| Çıktı | 179.949 |
| Standard tarifeyle tahmini model API karşılığı | **42,16 USD** |
| Kayıtlı Ultrafast moduna göre tahmini API karşılığı | **126,48 USD** |

## Kullanılan model ve ayarlar

Proje sahibinin belirttiği sürüm ayarları **V1 Lite**, **V2 Medium**, **V3 Ultra**. Aşağıdaki oturum kayıtları V3 geliştirme kapsamına ait. [Üç sürümün karşılaştırması](canli-rubrik.md)

| Kullanım | Oturum kaydındaki model | İstek | Token | Standard API karşılığı |
|---|---|---:|---:|---:|
| Ana sohbet | OpenAI GPT‑6.2 Sol (`gpt-6.2-sol`) | 319 | 99.523.247 | 20,45 USD |
| Yardımcı ajanlar | OpenAI GPT‑6.2 Sol (`gpt-6.2-sol`) | 307 | 90.677.908 | 21,71 USD |

Ana sohbetin beş turunda ve yedi yardımcı ajanın oturum ayarlarında **Ultrafast** işlem modu kayıtlı. Dört ana turda ve sekiz ajan turunda **Ultra** akıl yürütme ayarı kayıtlı. İlk ana tur için akıl yürütme ayarı bulunmuyor. Ajan turlarının 46 dk 09 sn toplamı ana turlarla paralel ilerlediği için süreye ayrıca eklenmedi.

Maliyet, kayıtlı istekleri önbelleksiz girdi, önbellekten okunan girdi ve çıktı tarifeleriyle ayrı ayrı fiyatlandırır. 383 uzun bağlam isteğinde 272 bin token eşiği üstü tarife kullanıldı. Ultrafast tahmini, kayıtlı işlem moduna göre 13 Aralık 2026 tarihindeki 3× katsayısını tüm isteklere uygular. İstek başına faturalama kademesi kayıtta bulunmuyor. Tutarlar API fiyatı üzerinden tahmindir. Codex faturası, araç ve barındırma maliyetleri kapsam dışında. [OpenAI model fiyatlandırması](https://developers.openai.com/api/docs/models/gpt-6.2-sol)
