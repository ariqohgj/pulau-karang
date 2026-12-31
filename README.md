# Pulau Karang — Cozy Island Farm v4 (3D Web & Android-Ready)

Game bertani 3D *stylized* tropis berbasis web (**Three.js + TypeScript + Vite**) yang terinspirasi dari *Coral Island* dan *Harvest Moon: Back to Nature / SoS: FoMT*. Proyek ini sudah dilengkapi konfigurasi **Capacitor** sehingga siap di-port menjadi aplikasi **Android (APK/AAB)**.

## Fitur Lengkap v4 (Kalender, Festival Interaktif, Event Warga & Ekonomi Baru!)
- **Kebun & Rumah (Farm Homestead):** Lahan kebun 8×6, rumah upgradeable 3 tingkat (**Pondok Pantai → Vila Kayu Tropis → Resort Karang Agung**), kandang ternak barat (**Ayam Pulau** & **Sapi Tropis**), sumur batu, **Kotak Kirim** (bonus **+10%** harga jual saat tidur!), dermaga memancing selatan, 6 dekorasi pulau, serta **Jembatan Timur** menuju kota.
- **Kota Karang (Town District Terpisah!):** Alun-alun cobblestone dengan **Air Mancur Karang**, **Toko Bibit Sari**, **Bengkel & Peternakan Budi**, **Balai Selam Maya** (plus dermaga & pelampung selam), **Kafe Kelapa (Raka)** untuk beli minuman/makanan pemulih stamina (**Es Jus Kelapa 40g**, **Sup Ikan Karang 75g**, **Paket Tropis Spesial 130g**), **Gerbang Gua Tambang** di utara, lampu jalan menyala saat senja/malam, dan **Jembatan Barat** kembali ke kebun.
- **Kalender Musim 14 Hari (Klik Kartu Tanggal/Jam!):** Menampilkan grid kalender 14 hari lengkap dengan penanda **Hari Ini**, **4 Festival Musiman**, **4 Ulang Tahun Warga (hadiah 2× hati!)**, **Tren Pasar Harian**, serta progres **Event Hati Warga**.
- **4 Festival Musiman Interaktif:**
  - **Hari 4 — Pasar Tani Pesisir:** Semua harga jual naik **+20%** + klaim bonus **+120g & 2 Bibit Stroberi**.
  - **Hari 7 — Festival Panen Tropis:** Lomba hasil panen interaktif (serahkan hasil kebun terbaikmu — **Nanas Emas** Juara 1 `+480g + Mutiara`).
  - **Hari 11 — Lomba Mancing Dermaga:** Kompetisi tangkapan laut (**Ikan Koi Laut** Juara 1 `+450g + 2 Bijih Emas`).
  - **Hari 14 — Festival Lentera Laut:** Pilih 1 dari 3 harapan lentera (*Rezeki Melimpah +380g*, *Persahabatan Erat +1.0♥ semua warga*, atau *Berkah Laut +2 Mutiara & +1 Kristal*).
- **4 NPC Hidup, Ulang Tahun & Event Hati (`npcBehavior.ts` & `events.ts`):** **Sari** (Ultah Hari 3), **Budi** (Ultah Hari 5), **Maya** (Ultah Hari 10), dan **Raka** (Ultah Hari 12). Semua NPC punya jadwal jam/cuaca, animasi jalan & properti tangan, gelembung pikiran melayang, badge aktivitas, serta **4 Event Hati interaktif** (terbuka saat **≥ 2♥** dengan 2 pilihan cerita & hadiah unik!).
- **Ekonomi Terkalibrasi:** Margin bibit→panen berimbang (**Lobak 25→50g**, **Selada 40→110g**, **Stroberi 80→140g panen ulang**, **Nanas 120→340g**), **Tren Pasar Harian** (`+25%` kategori bergilir / `+30%` hasil pantai / `+20%` semua saat Pasar Tani), **bonus +10% Kotak Kirim**, **pakan ternak 10g/ekor** (dengan fallback rumput liar gratis bila emas menipis), pembersihan sampah karang `+20g` + bonus konservasi satu kali `+250g & 2 Mutiara` saat 100%, serta harga ternak/upgrade yang terasa lebih progresif.
- **Hewan Ternak (Kandang Barat):** **Ayam Pulau** (280g, Telur Segar 60g+) & **Sapi Tropis** (650g, Susu Tropis 125g+) dengan animasi berkeliaran, palung pakan, elus untuk menambah hati, dan kapasitas hingga 6 ekor.
- **Gua Tambang Karang (Lantai 1–5):** Masuk dari tebing utara Kota Karang — interior gua 3D dengan obor berkedip, kristal bercahaya, tangga turun, **Batu**, **Bijih Besi**, **Bijih Emas**, dan **Kristal Laut**.
- **Selam Terumbu Karang (Bawah Laut 3D):** Masuk dari **Balai Selam Maya** di Kota Karang — sinar matahari menembus air, rumput laut bergoyang, gelembung naik, kawanan ikan tropis, bersihkan sampah laut untuk memulihkan **Skor Terumbu Karang (0–100%)**, plus pungut **Mutiara Pulau**, **Bintang Laut**, & **Rumput Laut**.
- **Upgrade Alat & Rumah:** **Penyiram Emas** (450g, 40 air & 3 petak), **Cangkul Besi** (280g + 3 Bijih Besi, 3 petak), **Beliung Emas** (550g + 3 Bijih Emas, 2× hasil tambang & hemat stamina), serta **Upgrade Rumah Lv.2 (800g) & Lv.3 (1800g)** (stamina maks `100 → 130 → 160`).
- **Dekorasi Pulau Live 3D:** Lentera Tiki, Lengkungan Bunga Tropis, Bangku Kayu Pantai, Kolam Teratai Kecil, Patung Penyu Emas, dan Hammock Santai Pantai.
- **Core Loop Bertani & Audio:** Siklus hari/hujan, memancing di dermaga, auto-save `localStorage` (aman migrasi dari save lama), audio sintetis Web Audio API, dan kontrol PC + Sentuh/HP.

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
