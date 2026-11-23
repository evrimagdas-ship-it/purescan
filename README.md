[purescan_proje_dok_mantasyonu.md](https://github.com/user-attachments/files/35275392/purescan_proje_dok_mantasyonu.md)
# PureScan

**Barkod ve Görüntü İşleme (OCR) Tabanlı Kişiselleştirilmiş Ürün İçerik ve Alerjen Analiz Uygulaması**

PureScan, kullanıcıların market ürünlerinin barkodlarını veya paket üzerindeki içindekiler etiketlerini kamera aracılığıyla tarayarak kendi kişisel alerjen ve hassasiyet profillerine göre anlık risk analizi yapmalarını sağlayan **React Native (TypeScript)** tabanlı bir mobil uygulamadır.

---

## Temel Özellikler

* **Barkod Tarama & API Sorgulama:** Ürün barkodunu (EAN-13 / UPC) okuyarak **Open Food Facts API** üzerinden ürün adını, markasını ve içindekiler listesini otomatik çeker.
* **OCR (Görüntü İşleme ile Metin Okuma) Desteği:** Barkodu veritabanında bulunmayan veya etiketi güncellenmiş ürünlerde içindekiler metnini kamera görüntüsünden okuyarak analiz eder.
* **Kişiselleştirilmiş Alerjen Profili:** Kullanıcıların hassas olduğu alerjenleri (*Glüten, Süt/Laktoz, Yer Fıstığı, Sert Kabuklu Yemişler, Yumurta, Soya, Susam, Deniz Ürünleri*) ve özel yasaklı bileşenleri cihazda kalıcı olarak saklar.
* **İki Seviyeli Risk & Bulaş Analizi:**
  * **Yüksek Risk (Kırmızı):** İçindekiler listesinde doğrudan tespit edilen alerjenler.
  * **Dikkat / Şüpheli (Sarı):** *"İz miktarda içerebilir"* veya *"aynı hatta üretilmiştir"* gibi çapraz bulaş uyarıları ve eksik içerik verisi.
  * **Güvenli (Yeşil):** Kullanıcının seçtiği alerjenlerle eşleşme bulunmayan ürünler.
* **Tarama Geçmişi:** Önceki taramaları ve risk durumlarını yerel depolamada (`AsyncStorage`) saklayarak hızlı erişim sağlar.

---

## Kullanılan Teknolojiler ve Mimari

| Katman | Teknoloji / Kütüphane |
| :--- | :--- |
| **Çatı (Framework)** | React Native (0.88+) & TypeScript |
| **Navigasyon** | `@react-navigation/native`, `@react-navigation/native-stack` |
| **Yerel Depolama** | `@react-native-async-storage/async-storage` |
| **Kamera & Barkod** | `react-native-vision-camera` |
| **OCR (Metin Tanıma)** | Görüntü tabanlı metin çıkarma servisi / ML Kit |
| **Veri Kaynağı** | Open Food Facts REST API |

---

## Proje Klasör Yapısı

```text
purescan/
├── src/
│   ├── types/
│   │   └── index.ts             # Ürün, alerjen profili ve tarama sonucu tip tanımları
│   ├── constants/
│   │   └── allergens.ts         # Alerjen anahtar kelime sözlüğü ve bulaş kalıpları
│   ├── services/
│   │   ├── openFoodFacts.ts     # Barkod ile ürün bilgisi sorgulama servisi
│   │   ├── ocrService.ts        # Etiket görüntüsünden metin okuma (OCR) servisi
│   │   └── storageService.ts    # Kullanıcı profili ve tarama geçmişi yönetimi
│   ├── utils/
│   │   └── allergenAnalyzer.ts  # Metin normalizasyonu ve alerjen eşleştirme motoru
│   ├── screens/
│   │   ├── ScanScreen.tsx       # Ana barkod ve OCR tarama ekranı
│   │   ├── ResultScreen.tsx     # Risk durumu ve içerik analiz ekranı
│   │   ├── ProfileScreen.tsx    # Kişisel alerjen filtreleri ayar ekranı
│   │   └── HistoryScreen.tsx    # Geçmiş taramalar ekranı
│   └── navigation/
│       └── AppNavigator.tsx     # Uygulama ekran yönlendirmeleri
├── App.tsx
├── tsconfig.json
└── package.json
```

---

## Kurulum ve Çalıştırma (Windows / Android)

### 1. Gereksinimler
* **Node.js** (LTS sürümü)
* **JDK 17** (`JAVA_HOME` ortam değişkeni ayarlı)
* **Android Studio** (Android SDK, Platform Tools ve AVD Emülatör kurulu; `ANDROID_HOME` ayarlı)

### 2. Projeyi İndirme ve Bağımlılıkları Yükleme
```bash
git clone https://github.com/kullanici-adi/purescan.git
cd purescan
npm install
```

### 3. Uygulamayı Android Emülatörde Çalıştırma
Android Studio üzerinden sanal cihazı (AVD) başlattıktan sonra proje kök dizininde şu komutu çalıştırın:
```bash
npx react-native run-android
```

---

## Uygulama İş Akışı

1. **Profil Oluşturma:** Kullanıcı **Alerjen Profilim** ekranından kaçınmak istediği alerjenleri seçer.
2. **Ürün Tarama:** **Tarama Ekranı**'nda barkod kameraya okutulur; barkod kayıtlı değilse içindekiler etiketinin fotoğrafı çekilerek OCR çalıştırılır.
3. **Analiz ve Uyarı:** İçerik metni normalize edilerek kullanıcının profiliyle karşılaştırılır ve **Sonuç Ekranı**'nda renk kodlu uyarı kartı gösterilir.

---

## Geliştirme Yol Haritası

- [x] Proje mimarisi ve TypeScript veri modellerinin kurgulanması
- [ ] Alerjen profili ve yerel depolama (`AsyncStorage`) entegrasyonu
- [ ] Barkod okuma ve Open Food Facts API bağlantısı
- [ ] Etiket fotoğrafı üzerinden OCR metin okuma modülü
- [ ] Alerjen ve çapraz bulaş eşleştirme algoritmasının tamamlanması
- [ ] Arayüz iyileştirmeleri ve uçtan uca testler
