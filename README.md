# Akıllı Kampüs İzleme Arayüzü

Gebze Teknik Üniversitesi (GTÜ) **Gebze İstasyonu** için geliştirilmiş, Electron tabanlı Akıllı Kampüs çevre, hava kalitesi ve meteoroloji izleme arayüzü.

## Mimari Genel Bakış

Sistem iki bağımsız bileşenden oluşur:

1. **Masaüstü İzleme Arayüzü (Dashboard):** Electron + React tabanlı istemci uygulamasıdır. Yerel `api.cjs` köprüsü aracılığıyla canlı sensör verilerini REST API üzerinden alır ve yapay zeka tahminlerini ayrı bir servis üzerinden görüntüler.
2. **AI Tahmin & Haftalık Otomasyon Servisi (`docker-ai-server/`):** Sunucu üzerinde Docker konteyneri olarak çalışan bağımsız servistir. Geçmiş kampüs verileri ve T.C. Çevre, Şehircilik ve İklim Değişikliği Bakanlığı (ÇŞİDB) referans verilerini periyodik olarak birleştirerek tahmin, anomali ve risk analizleri üretir.

> Canlı sensör akışı ile yapay zeka tahmin servisi farklı portlarda çalıştığı için tahmin servisindeki eğitim, güncelleme veya yeniden başlatma işlemleri veri toplama hattını kesintiye uğratmaz.

## Özellikler

- **8 İzleme Sekmesi:**
  - **Meteoroloji:** Sıcaklık, nem, basınç, rüzgâr, yağış, ışık ve türetilmiş atmosferik değerler
  - **Partikül Madde:** PM1.0, PM2.5, PM10 ve TSP takibi
  - **Hava Olayları:** Gruplandırılmış atmosferik olay ve durum panelleri
  - **Gazlar:** O₃, NO₂, SO₂, CO ve CO₂ ölçümleri
  - **Ham Değerler ve Birim Dönüşümleri:** `ppm` ve `µg/m³` karşılaştırma tabloları
  - **Ulusal HKİ:** Hava kalitesi indeksi ve baskın kirletici görünümü
  - **Kameralar:** Yaya/araç hareket sayımları ve yetki koduyla korunan canlı görüntü erişimi
  - **Tahmin & AI:** 6 saat, 24 saat, 72 saat ve 7 günlük tahmin grafikleri, güven aralıkları, beklenen hava/hava kalitesi riskleri, ani düşüş/yükseliş anomalileri ve model doğruluk geçmişi (`MAE`, `RMSE`, `R²`)
- **Zaman Aralıkları:** 1 sa, 6 sa, 24 sa, 7 gün ve 30 gün
- **Görünüm Modları:** Çalışma görünümü, büyük ekran (wall) modu, ayrı pencere açma ve simülasyon modu
- **Oturum ve Erişim Kontrolü:** Canlı veri görünümü için oturum doğrulaması; yapılandırma ve gizli anahtarlar repo dışında tutulur

## Kurulum ve Çalıştırma

### Masaüstü Arayüzü

```bash
npm install
npm start
```

Gerekli ortam değişkenleri (opsiyonel):

- `CAMPUS_API_URL`: Canlı REST API uç noktası
- `CAMPUS_API_TOKEN`: API okuma yetki anahtarı
- `CAMPUS_API_MODE`: `flux` veya `json`
- `ML_API_URL`: Uzak AI tahmin servisi adresi (varsayılan port: `1890`)

> Hassas bilgiler (`.env`, `runtime.config.json`, `auth.config.json`) `.gitignore` ile sürüm kontrolü dışında tutulmalıdır.

### Paketleme

```bash
# Geçici dizine paket oluştur
npm run build

# Windows (NSIS kurulum ve taşınabilir .exe)
npm run win

# macOS (.app / DMG)
npx electron-builder --mac --arm64 --dir --publish never
```

### Sunucu Tarafı AI Servisi (`docker-ai-server/`)

1. `docker-ai-server/` klasörünü hedef sunucuya kopyalayın.
2. `.env.example` dosyasını `.env` olarak kopyalayıp kendi API bilgilerinizi girin.
3. İsteğe bağlı olarak ÇŞİDB veya geçmiş veri CSV/JSON dosyalarınızı `kayıtlar/csb/` klasörüne bırakın.
4. Servisi başlatın:

```bash
docker compose up -d --build
```

Konteyner çalışır durumdayken haftalık veri senkronizasyonu ve öz-eğitim görevi her Pazartesi `03:00` (`Europe/Istanbul`) saatinde otomatik olarak çalışır.

## Lisans / Not

Bu depo yalnızca genel sistem mimarisini ve arayüz kaynak kodlarını içerir. Gerçek sunucu adresleri, erişim anahtarları, kullanıcı bilgileri ve istasyon veri kayıtları depo dışında saklanmalıdır.
