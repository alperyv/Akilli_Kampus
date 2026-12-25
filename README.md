# Akıllı Kampüs İzleme Arayüzü (v0.1.0)

Gebze Teknik Üniversitesi (GTÜ) **Gebze İstasyonu** için geliştirilmiş, Electron tabanlı Akıllı Kampüs izleme masaüstü ve web arayüzü.

## Özellikler

- **7 İzleme Panosu:** Meteoroloji, Partikül Madde, Hava Olayları, Gazlar, Ham Değerler, Ulusal HKİ ve Kameralar
- **Zaman Aralığı Seçimi:** 1 saat, 6 saat, 24 saat, 7 gün ve 30 gün görünümleri
- **Görünüm Modları:** Çalışma görünümü, büyük ekran (wall) modu ve ayrı pencere desteği
- **Yerel API Köprüsü (`api.cjs`):** İsteğe bağlı olarak `TANSU_INFLUX_TOKEN` ve `TANSU_INFLUX_ORG` ortam değişkenleri ile InfluxDB sorgu desteği

## Kurulum ve Çalıştırma

```bash
npm install
npm start
```

### Doğrulama ve Derleme

```bash
# Panoları ve simülasyon verilerini doğrula
npm test

# Masaüstü paketi oluştur
npm run build

# Windows (NSIS kurulum ve taşınabilir) paketi oluştur
npm run win

# macOS (DMG) paketi oluştur
npm run mac
```
