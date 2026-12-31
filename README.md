# Pulau Karang — Cozy Island Farm v2 (3D Web & Android-Ready)

Game bertani 3D *stylized* tropis berbasis web (**Three.js + TypeScript + Vite**) yang terinspirasi dari *Coral Island* dan *Harvest Moon: Back to Nature / SoS: FoMT*. Proyek ini sudah dilengkapi konfigurasi **Capacitor** sehingga siap di-port menjadi aplikasi **Android (APK/AAB)**.

## Fitur Lengkap v2
- **Pulau 3D Tropis Diperluas:** Pantai pasir, laut biru beriak, pondok upgradeable 3 tingkat (**Pondok Pantai → Vila Kayu Tropis → Resort Karang Agung**), kandang ternak barat, pintu gua tambang barat laut, sumur batu, **Kotak Kirim**, kios **Toko Pulau Karang**, dermaga selatan + perahu kecil + pelampung selam, burung camar, kupu-kupu, awan, kunang-kunang malam, dan 6 slot dekorasi pulau.
- **Hewan Ternak (Kandang Barat):** **Ayam Pulau** (Telur Segar) & **Sapi Tropis** (Susu Tropis) dengan animasi berkeliaran, palung pakan, elus untuk menambah hati, dan beli hewan baru hingga 6 ekor.
- **Gua Tambang Karang (Lantai 1–5):** Interior gua 3D dengan obor berkedip, kristal bercahaya, tangga turun, **Batu**, **Bijih Besi**, **Bijih Emas**, dan **Kristal Laut**.
- **Selam Terumbu Karang (Bawah Laut 3D):** Sinar matahari menembus air, rumput laut bergoyang, gelembung naik, kawanan ikan tropis, bersihkan sampah laut untuk memulihkan **Skor Terumbu Karang (0–100%)** dan membuat warna karang makin cerah, plus pungut **Mutiara Pulau**, **Bintang Laut**, & **Rumput Laut**.
- **3 NPC, Pertemanan & Hadiah:** **Sari** (Toko Bibit), **Budi** (Peternak & Penempa), dan **Maya** (Penyelam Terumbu Karang) lengkap dengan hati pertemanan (`0–5`), dialog unik, dan sistem **beri hadiah** favorit harian!
- **Festival Musiman:** **Festival Panen Tropis** (Hari ke-7) & **Festival Lentera Laut** (Hari ke-14) lengkap dengan bendera warna-warni, lentera mengapung di laut, serta hadiah emas/item/hati warga.
- **Upgrade Alat & Rumah:** **Penyiram Emas** (40 air & 3 petak), **Cangkul Besi** (3 petak), **Beliung Emas** (2× hasil tambang & hemat stamina), serta **Upgrade Rumah Lv.2 & Lv.3** (stamina maks `100 → 130 → 160`).
- **Dekorasi Pulau Live 3D:** Lentera Tiki, Lengkungan Bunga Tropis, Bangku Kayu Pantai, Kolam Teratai Kecil, Patung Penyu Emas, dan Hammock Santai Pantai.
- **Core Loop Bertani & Audio:** 4 bibit (**Lobak Pulau**, **Selada Karang**, **Stroberi Tropis** panen berulang, **Nanas Emas**), siklus hari/hujan, memancing di dermaga, auto-save `localStorage`, audio sintetis Web Audio API, dan kontrol PC + Sentuh/HP.

## Menjalankan di Web (Lokal)
```bash
npm install
npm run dev
```

Build produksi web standar:
```bash
npm run build
```

Build versi satu file HTML mandiri:
```bash
SINGLE_FILE=true npm run build
```

## Porting ke Android (via Capacitor)
Pastikan Android Studio / Android SDK sudah terpasang di PC:
```bash
npm install @capacitor/android
npm run build
npx cap add android
npx cap sync android
npx cap open android
```
Dari Android Studio tinggal klik **Build → Generate Signed Bundle / APK**!
