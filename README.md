# Pulau Karang — Cozy Island Farm v2 (3D Web & Android-Ready)

Game bertani 3D *stylized* tropis berbasis web (**Three.js + TypeScript + Vite**) yang terinspirasi dari *Coral Island* dan *Harvest Moon: Back to Nature / SoS: FoMT*. Proyek ini sudah dilengkapi konfigurasi **Capacitor** sehingga siap di-port menjadi aplikasi **Android (APK/AAB)**.

## Fitur Lengkap v3 (Kebun & Kota Terpisah!)
- **Kebun & Rumah (Farm Homestead):** Lahan kebun 8×6, rumah upgradeable 3 tingkat (**Pondok Pantai → Vila Kayu Tropis → Resort Karang Agung**), kandang ternak barat (**Ayam Pulau** & **Sapi Tropis**), sumur batu, **Kotak Kirim**, dermaga memancing selatan, 6 dekorasi pulau, serta **Jembatan Timur** menuju kota.
- **Kota Karang (Town District Terpisah!):** Alun-alun cobblestone dengan **Air Mancur Karang**, **Toko Bibit Sari**, **Bengkel & Peternakan Budi**, **Balai Selam Maya** (plus dermaga & pelampung selam), **Kafe Kelapa (Raka)** untuk beli minuman/makanan pemulih stamina (**Es Jus Kelapa**, **Sup Ikan Karang**, **Paket Tropis Spesial**), **Gerbang Gua Tambang** di utara, lampu jalan menyala saat senja/malam, dan **Jembatan Barat** kembali ke kebun.
- **Hewan Ternak (Kandang Barat):** **Ayam Pulau** (Telur Segar) & **Sapi Tropis** (Susu Tropis) dengan animasi berkeliaran, palung pakan, elus untuk menambah hati, dan beli hewan baru hingga 6 ekor.
- **Gua Tambang Karang (Lantai 1–5):** Masuk dari tebing utara Kota Karang — interior gua 3D dengan obor berkedip, kristal bercahaya, tangga turun, **Batu**, **Bijih Besi**, **Bijih Emas**, dan **Kristal Laut**.
- **Selam Terumbu Karang (Bawah Laut 3D):** Masuk dari **Balai Selam Maya** di Kota Karang — sinar matahari menembus air, rumput laut bergoyang, gelembung naik, kawanan ikan tropis, bersihkan sampah laut untuk memulihkan **Skor Terumbu Karang (0–100%)**, plus pungut **Mutiara Pulau**, **Bintang Laut**, & **Rumput Laut**.
- **4 NPC Hidup dengan Rutinitas & Persona (`npcBehavior.ts`):** **Sari** (Toko Bibit — merawat bunga pagi, jaga toko, rehat di air mancur), **Budi** (Bengkel & Peternakan — menempa dengan palu, cek gua tambang, ngopi siang di Kafe), **Maya** (Balai Selam — memantau kejernihan laut, mencatat riset dengan clipboard, menikmati senja), dan **Raka** (Kafe Kelapa — barista dengan cangkir kopi, jalan santai cari ide resep). Semua NPC berjalan mengikuti jadwal jam & cuaca, menoleh/melambai saat kamu mendekat, berkumpul di alun-alun saat Festival, memunculkan gelembung pikiran melayang, dan punya badge aktivitas + dialog pertemanan (`0–5` hati + hadiah favorit harian)!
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
