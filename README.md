# Pulau Karang — Cozy Island Farm v10 (Procedural Cartoon PBR + Instancing + Bloom & Color Grade)

Game bertani 3D *stylized* tropis berbasis web (**Three.js + TypeScript + Vite**) yang terinspirasi dari *Coral Island* dan *Harvest Moon: Back to Nature / SoS: FoMT*. Proyek ini sudah dilengkapi konfigurasi **Capacitor** sehingga siap di-port menjadi aplikasi **Android (APK/AAB)**.

## Fitur Lengkap v10 (GPU Instancing + Selective HDR Bloom + Cozy Color Grading!)
- **GPU Instancing (`instancing.ts`):** Ratusan rumpun rumput kartun bergoyang ditiup angin (shader *wind sway*), padang bunga liar 5 kelopak warna-warni, kerikil & karang pantai, 48 bingkai petak kebun (`48 → 1` draw call), bendera festival warna-warni, gugusan kristal bercahaya di Gua Tambang, dan polip terumbu karang di bawah laut seluruhnya digambar memakai `THREE.InstancedMesh` demi visual lebih rimbun & performa tetap mulus.
- **Selective HDR Bloom + Cozy Cartoon Color Grading (`postprocess.ts`, `engine.ts`):** Pipeline *post-processing* `EffectComposer` + `HalfFloatType` MSAA + `UnrealBloomPass` selektif (hanya melingkari lentera, jendela malam, api unggun, kristal gua, mutiara & kilau panen tanpa membakar dinding/pasir siang hari) + shader **Cozy Color Grade** adaptif **9 mood** (*Semi*, *Panas*, *Gugur*, *Hujan*, *Senja*, *Malam*, *Interior*, *Gua Tambang*, & *Terumbu Karang*) lengkap dengan *split-tone* hangat/sejuk, *smart vibrance*, S-curve kontras halus, dan *vignette* lembut!
- **Procedural 3D Modeling (`meshKit.ts`, `animals.ts`, `worldBuilder.ts`, `town.ts`, `plaza.ts`, `beach.ts`, `interiors.ts`, `zones.ts`):** Seluruh aset 3D dipahat secara prosedural dengan `ExtrudeGeometry` berbevel bulat (dinding, dek, kusen, peti, perahu dayung melengkung), `LatheGeometry` (tiang beranda & sumur bubut, air mancur bertingkat, tubuh ayam), `TubeGeometry` (tanduk & ekor sapi melengkung, pancuran air), **daun palem 3D melengkung berurat V**, **kanopi toko melengkung bergelombang (*scalloped awning*)**, **batu organik berlekuk**, serta **Sapi Tropis & Ayam Pulau berlekuk bulat** (lengkap dengan lonceng kuningan & mata berkilau).
- **Stylized Cartoon PBR Material, Procedural Normal/Roughness Map & Tropical IBL (`textures.ts`, `engine.ts`):** Semua tekstur dibuat 100% prosedural dari *tileable FBM noise* lengkap dengan **Albedo + Tangent-Space Normal Map (Sobel 3×3) + Roughness Map** (rumput, pasir, tanah cangkul basah berkilau, laut beriak silang, kayu berurat, genteng keramik mengkilap, plester *stucco*, batu karang, kulit kayu, kain tenun, dan urat daun) dipadukan dengan **Tropical Sky/Lagoon IBL (`PMREMGenerator`)** dan bayangan **2048×2048** agar tetap **cerah, hangat, dan kartunis**!
- **Pindah Map Seamless & Lock Minigame (`engine.ts`, `hud.ts`):** Pindah antar Kebun, Kota Karang, Lapangan Kota, Tepi Pantai, Gua Tambang, Terumbu Karang, maupun keluar rumah/toko cukup dengan berjalan melewati jembatan/gerbang/keset pintu (interaksi manual khusus untuk masuk ke dalam bangunan). Minigame festival & latihan terkunci rapi sampai selesai agar tidak ter-close tidak sengaja.
- **Toko & Bangunan Terfokus (`hud.ts`, `index.html`):** Setiap bangunan kini hanya menampilkan keperluannya sendiri — **Toko Bibit Sari** (`Bibit`, `Jual`, `Hadiah Cinta`) dan **Bengkel & Peternakan Budi** (`Alat & Rumah`, `Kayu & Batu`, `Ternak`, `Dekorasi`), sementara **Kafe Kelapa** khusus makanan/stamina & **Balai Selam Maya** khusus menyelam terumbu.
- **Grinding & Pembelian Kayu/Batu Seimbang (`data.ts`, `worldBuilder.ts`, `zones.ts`, `engine.ts`):** Ranting/kayu kelapa & batu karang **tumbuh ulang tiap pagi** di petak pinggir kebun (**+2** per bersihkan, **2 ST**), ditambah **2 bundel Kayu Kelapa & 2 tumpukan Batu Karang** gratis setiap hari di pinggir pulau. Di **Gua Tambang**, batu biasa kini memberi **+2–3 Batu** dan setiap bijih/kristal memberi bonus **+1 Batu**. Bisa juga beli satuan/bundel di **Bengkel Budi (`Kayu & Batu`: 25g/pcs, 115g/5pcs)**!
- **Aksi Berbasis Arah Hadap (`engine.ts`):** Semua zona (Kebun, Kota, Lapangan, Pantai, Rumah, Toko, Tambang, & Terumbu) kini memakai *resolver* tunggal (`facingDot` + `pickFacingCandidate`) — pintu keluar, tangga tambang, sumur, maupun stasiun rumah **hanya aktif kalau kamu menghadap ke arahnya** (nggak lagi kepencet keluar tambang saat membelakangi pintu sambil menghadap batu!).
- **Desain UI & HUD Estetik (`style.css`, `index.html`, `hud.ts`):** Antarmuka dirombak total dengan tipografi **Fredoka + Nunito**, tekstur *parchment* linen halus, bevel kayu hangat, **utility dock** menyatu di kanan atas, **travel tray** satu baris rapi, **hotbar** berbevel indikator aktif, **Tas bertab 4 kategori** (`Ringkasan`, `Isi Tas`, `Warga ♥`, `Ternak`) dengan grid 2 kolom, **Kalender dinding** lengkap dengan header `Sen–Min` & grid jam buka toko 2 kolom, serta **dialog NPC *visual-novel*** di bawah layar agar dunia 3D tetap terlihat!
- **Desain Karakter Cartoon-Human (`character.ts`):** Pemain dan seluruh **6 NPC** (**Sari, Budi, Maya, Raka, Dewi, Nando**) dirombak dengan proporsi manusia kartun bergaya *cozy 3D* — kepala & torso *LatheGeometry* ramping, leher, bahu & lengan artikulasi lengkap dengan tangan/jempol, **kaki & sepatu animasi jalan** (termasuk rok/celana & kaus kaki), mata berlapis (iris warna unik, pupil, bulu mata, *catchlights* & kedip otomatis), alis, hidung mungil, senyum hangat, poni & gaya rambut unik (sanggul bunga Sari, kuncir kuda Maya, jenggot/kumis Kapten Nando, dsb.), serta detail pakaian khas & ransel petani.
- **Sistem Afeksi & Status Hubungan (`romance.ts`):** Hati warga kini berkembang hingga **10♥** dengan warna & tingkat hubungan (**Kenalan → Teman → Sahabat → Akrab → Spesial → Pacar ♥ → Pasangan Hidup ♥**). Semua **6 warga** (**Sari, Budi, Maya, Raka, Dewi, Nando**) bisa diajak pacaran maupun dinikahi!
- **Kalung Kerang (Pacaran) & Bulu Biru Karang (Menikah):** Beli di tab **Alat & Rumah** toko (**Kalung Kerang 350g**, syarat **≥ 4♥** untuk pacaran; **Bulu Biru Karang 1200g**, syarat **Rumah Lv.3 & ≥ 8♥** untuk melamar!).
- **Upacara Pernikahan & Kehidupan Rumah Tangga:** Melamar membuka upacara pernikahan spesial di **Lapangan Kota Karang** (+0.5♥ semua warga!). Setelah menikah, pasanganmu tinggal di dalam **rumahmu (`home_interior`)**, menyambut dengan dialog hangat & memberi **Bekal Cinta (+35 Stamina + item khas) 1×/hari**!
- **2 Warga Baru dengan Jadwal & Persona (`character.ts`, `npcBehavior.ts`, `events.ts`):**
  - **Koki Dewi** (Ultah Hari 8) — mengenakan topi koki tinggi & sendok kayu, jalan dari Toko Sari → Kafe Kelapa → Air Mancur → Gerbang Lapangan, punya **Event Hati** & menjadi tuan rumah **Festival Memasak Karang**.
  - **Kapten Nando** (Ultah Hari 2) — mengenakan topi nahkoda putih-emas & dayung kayu, jalan dari Dermaga Selatan → Balai Selam Maya → Bengkel Budi → Dermaga Senja, punya **Event Hati** & menjadi tuan rumah **Balap Perahu Layar**.
- **Sistem Hari (`Senin`–`Minggu`), Jam Buka Toko & Hari Libur Mingguan (`schedules.ts`):**
  - **Toko Bibit Sari:** `08:00–17:00`, **Libur Rabu** & hari festival.
  - **Bengkel & Peternakan Budi:** `08:00–17:00`, **Libur Selasa** & hari festival.
  - **Kafe Kelapa (Raka):** `10:00–21:00`, **Libur Senin**.
  - **Balai Selam Maya:** `08:00–18:00`, **Libur Kamis** & hari festival.
  - Pintu menampilkan badge `[BUKA]` / `[TUTUP]`, jadwal lengkap + status langsung tampil di **Kalender Musim**, dan NPC jalan santai di kota saat sedang libur!
- **2 Lomba Festival Baru (`minigames.ts`):**
  - **Hari 6 — Festival Memasak Karang (Lapangan Kota):** Minigame **Api Koki Tropis (24 detik)** — masukkan bahan sesuai urutan & tekan **SAJIKAN!** di zona api emas melawan **Dewi, Raka, dan Sari**!
  - **Hari 13 — Balap Perahu Layar (Tepi Pantai):** Minigame Canvas **Regatta Layar Karang (22 detik)** — pindah 3 jalur laut menghindari karang & tangkap angin emas melawan **Kapten Nando, Maya, dan Budi**!
- **Lapangan Kota Karang (`plaza.ts`):** Masuk lewat gerbang timur Kota Karang (atau chip **Lapangan**) — lapangan luas berbatu melingkar dengan **Panggung Festival & Podium**, **4 kios tenda warna-warni**, bangku & tikar piknik, untaian lampu & bendera warna-warni, tempat seluruh **6 warga** berkumpul saat festival besar (*Pasar Tani*, *Festival Memasak*, *Festival Panen*, *Lentera Laut*), atau coba **Latihan** dari Panggung kapan saja!
- **Tepi Pantai Karang (`beach.ts`):** Masuk lewat dermaga selatan Kota Karang (atau chip **Pantai**) — teluk pasir keemasan dengan **ombak buih animasi**, **Menara Penjaga Pantai**, **Bar Kelapa Tiki**, **payung pantai & handuk**, **rak papan selancar**, **api unggun senja**, dan **dermaga + 4 lintasan pelampung renang**!
- **Festival Renang Pantai (Hari 9):** Minigame Canvas **Lomba Renang Ombak (22 detik)** — tekan **KAYUH!/Spasi** saat jarum melintasi zona biru/emas untuk dorongan ombak melawan **Maya, Raka, dan Budi**, lengkap dengan rekor jarak terbaik (`m`), mode latihan harian, dan hadiah **Bintang Laut + Emas + Hati warga**!
- **Interior Rumah 3 Tingkat (`interiors.ts`):** Masuk lewat pintu rumahmu sebelum tidur atau memakai fasilitas!
  - **Lv.1 — Pondok Pantai:** **Kasur** (tidur/ganti hari & bangun di samping kasur) + **Televisi** (prakiraan cuaca besok akurat, tren pasar besok, jadwal festival & ulang tahun).
  - **Lv.2 — Vila Kayu Tropis:** Menambahkan **Kulkas** (simpan/ambil bahan makanan) + **Kamar Mandi / Bak Mandi** (berendam gratis 1×/hari **+45 Stamina**).
  - **Lv.3 — Resort Karang Agung:** Menambahkan **Dapur Resort** (6 resep masak pemulih stamina memakai bahan dari **Tas + Kulkas**) + **Lemari Barang Berharga** (simpan mutiara, kristal, ikan emas & koleksi langka).
- **Interior Toko & Bangunan Kota Karang (Masuk Dulu untuk Belanja!):** Klik pintu bangunan di Kota Karang untuk masuk ke dalam: **Toko Bibit Sari** (bibit/jual), **Bengkel & Peternakan Budi** (tungku perapian hangat, beli ternak, upgrade alat & rumah), **Kafe Kelapa** (pesan hidangan Raka), dan **Balai Selam Maya** (akuarium terumbu hidup dengan ikan berenang). Tombol toko cepat di HUD juga hanya aktif saat berada di dalam toko.
- **Kebun & Rumah (Farm Homestead):** Lahan kebun 8×6, rumah upgradeable 3 tingkat (**Pondok Pantai → Vila Kayu Tropis → Resort Karang Agung**), kandang ternak barat (**Ayam Pulau** & **Sapi Tropis**), sumur batu, **Kotak Kirim** (bonus **+10%** harga jual saat tidur!), dermaga memancing selatan, 6 dekorasi pulau, serta **Jembatan Timur** menuju kota.
- **Kota Karang (Town District Terpisah!):** Alun-alun cobblestone dengan **Air Mancur Karang**, **Toko Bibit Sari**, **Bengkel & Peternakan Budi**, **Balai Selam Maya** (plus dermaga & pelampung selam), **Kafe Kelapa (Raka)** untuk beli minuman/makanan pemulih stamina (**Es Jus Kelapa 40g**, **Sup Ikan Karang 75g**, **Paket Tropis Spesial 130g**), **Gerbang Gua Tambang** di utara, lampu jalan menyala saat senja/malam, dan **Jembatan Barat** kembali ke kebun.
- **Kalender Musim 14 Hari (Klik Kartu Tanggal/Jam!):** Menampilkan grid kalender 14 hari lengkap dengan penanda **Hari Ini**, **Jam Buka Toko live**, **7 Festival Musiman**, **6 Ulang Tahun Warga (hadiah 2× hati!)**, **Tren Pasar Harian**, serta progres **Event Hati Warga**.
- **7 Festival Musiman + Minigame ala Harvest Moon:**
  - **Hari 4 — Pasar Tani Pesisir (Lapangan Kota):** Minigame **Pesanan Kilat Pasar (20 detik)** — layani pesanan warga cepat dengan combo + semua harga jual **+20%**!
  - **Hari 6 — Festival Memasak Karang (Lapangan Kota):** Minigame **Api Koki Tropis (24 detik)** — racik bahan berurutan & sajikan tepat di api emas!
  - **Hari 7 — Festival Panen Tropis (Lapangan Kota):** Minigame **Panen Kilat Kebun (18 detik)** — ketuk tanaman matang di 12 petak (hindari batu!) + bonus item panen pilihanmu untuk melawan skor warga.
  - **Hari 9 — Festival Renang Pantai (Tepi Pantai):** Minigame **Lomba Renang Ombak (22 detik, Canvas)** — kayuh tepat di zona biru/emas untuk mengalahkan Maya, Raka, dan Budi!
  - **Hari 11 — Lomba Mancing Dermaga (Dermaga):** Minigame **Tarik Pancing Dermaga (22 detik, Canvas)** — tekan TARIK/Spasi saat pelampung di zona hijau/emas (**Ikan Koi Laut 56–84 cm!**) + bonus tangkapan andalan.
  - **Hari 13 — Balap Perahu Layar (Tepi Pantai):** Minigame **Regatta Layar Karang (22 detik, Canvas)** — hindari karang & tangkap angin emas melawan Kapten Nando, Maya, dan Budi!
  - **Hari 14 — Festival Lentera Laut (Lapangan Kota):** Minigame **Irama Lentera Laut (5 Lentera, Canvas malam)** — lepaskan lentera saat cincin angin emas menyatu; skor harmoni memperkuat hadiah harapan (*Rezeki Melimpah*, *Persahabatan Erat*, atau *Berkah Laut*) hingga **+50%**!
  - **Mode Latihan & Papan Peringkat Warga:** Klik **Latihan** di **Kalender Musim** untuk mencoba semua minigame kapan saja, catat rekor terbaik, dan dapat bonus latihan harian **+15g & +0.1♥** (1×/hari per minigame).
- **4 NPC Hidup, Ulang Tahun & Event Hati (`npcBehavior.ts` & `events.ts`):** **Sari** (Ultah Hari 3), **Budi** (Ultah Hari 5), **Maya** (Ultah Hari 10), dan **Raka** (Ultah Hari 12). Semua NPC punya jadwal jam/cuaca, animasi jalan & properti tangan, gelembung pikiran melayang, badge aktivitas, serta **4 Event Hati interaktif** (terbuka saat **≥ 2♥** dengan 2 pilihan cerita & hadiah unik!).
- **Ekonomi Terkalibrasi:** Margin bibit→panen berimbang (**Lobak 25→50g**, **Selada 40→110g**, **Stroberi 80→140g panen ulang**, **Nanas 120→340g**), **Tren Pasar Harian** (`+25%` kategori bergilir / `+30%` hasil pantai / `+20%` semua saat Pasar Tani), **bonus +10% Kotak Kirim**, **pakan ternak 10g/ekor** (dengan fallback rumput liar gratis bila emas menipis), pembersihan sampah karang `+20g` + bonus konservasi satu kali `+250g & 2 Mutiara` saat 100%, serta harga ternak/upgrade yang terasa lebih progresif.
- **Hewan Ternak (Kandang Barat):** **Ayam Pulau** (280g, Telur Segar 60g+) & **Sapi Tropis** (650g, Susu Tropis 125g+) dengan animasi berkeliaran, palung pakan, elus untuk menambah hati, dan kapasitas hingga 6 ekor.
- **Gua Tambang Karang (Lantai 1–5):** Masuk dari tebing utara Kota Karang — interior gua 3D dengan obor berkedip, kristal bercahaya, tangga turun, **Batu**, **Bijih Besi**, **Bijih Emas**, dan **Kristal Laut**.
- **Selam Terumbu Karang (Bawah Laut 3D):** Masuk dari **Balai Selam Maya** di Kota Karang — sinar matahari menembus air, rumput laut bergoyang, gelembung naik, kawanan ikan tropis, bersihkan sampah laut untuk memulihkan **Skor Terumbu Karang (0–100%)**, plus pungut **Mutiara Pulau**, **Bintang Laut**, & **Rumput Laut**.
- **Upgrade Alat & Rumah:** **Penyiram Emas** (450g, 40 air & 3 petak), **Cangkul Besi** (280g + 3 Bijih Besi, 3 petak), **Beliung Emas** (550g + 3 Bijih Emas, 2× hasil tambang & hemat stamina), serta **Upgrade Rumah Lv.2 (800g) & Lv.3 (1800g)** (stamina maks `100 → 130 → 160`).
- **Dekorasi Pulau Live 3D:** Lentera Tiki, Lengkungan Bunga Tropis, Bangku Kayu Pantai, Kolam Teratai Kecil, Patung Penyu Emas, dan Hammock Santai Pantai.
- **Atmosfer 4 Musim & Collision Solid Anti-Tembus (`collision.ts`):** Palet langit, laut, rumput, pasir, dan dedaunan berubah mengikuti musim (**Semi** dengan kelopak sakura, **Panas** dengan kilau sinar emas, **Gugur** dengan daun amber, **Hujan** dengan gerimis/kabut sejuk) baik di kebun maupun kota, lengkap dengan bayangan kontak bangunan, buih pantai di Kota Karang, lampu malam, kunang-kunang, serta **collision AABB + lingkaran mulus** pada seluruh rumah, kandang, toko, bengkel, kafe, balai selam, gerbang gua, air mancur, sumur, pagar, bangku, lampu jalan, pohon kelapa, dekorasi, dan batu tambang!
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
