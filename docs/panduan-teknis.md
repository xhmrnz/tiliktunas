# TilikTunas · Panduan teknis

[Kembali ke ringkasan proyek](../README.id.md) · [Proyeksi panen dan hasil pindai](#proyeksi-panen-dan-hasil-pindai)

**Pemindai tanaman berbasis web · Prototipe 1.6.0 · 2 Januari 2027**

TilikTunas membantu pengguna memotret satu tanaman, meninjau gambar, mengenali kandidat spesies, dan menyimpan hasil. Tujuan jangka panjangnya adalah mengikuti **tanaman yang sama** sejak ditanam hingga dipanen. Selada dipilih sebagai kandidat percobaan pertama untuk pengukuran dan prediksi berat.

**Mulai di Windows** dengan [Jalankan-TilikTunas.cmd](../Jalankan-TilikTunas.cmd) dan buka [TilikTunas lokal](http://127.0.0.1:3000/). Untuk demo tanpa server, buka `TilikTunas.html` setelah [membuat demo](#membuat-demo-satu-file).

**Baru di 1.6.0** — Hasil dan profil Kebun menampilkan **Cara merawat** untuk sekitar 150 tanaman umum: cahaya, air, peringatan racun dan tautan sumber.

**Baru di 1.5.0** — Menu utama menjadi **Kenali**, **Kebun** dan **Riwayat**. Favorit adalah penyaring di Riwayat. Pengukuran, segmentasi, validasi, dataset, model dan proyeksi dikumpulkan di [Alat lanjutan](http://127.0.0.1:3000/#tools). Visual 3D menampilkan tanaman contoh sebagai bentuk utuh yang bisa diputar penuh.

**Baru di 1.4.0** — Alur sehari-hari dibuat lebih ringkas. Di HP, **Kenali tanaman** langsung terlihat. Hasil menampilkan nama, tingkat keyakinan dan **Tambah ke Kebun**. Ukuran, segmentasi dan angka teknis ada di **Ukur tanaman dan detail lain**. **Simpan** berganti menjadi **Jadikan favorit**. Profil tanaman memiliki tombol **Sudah disiram**. Panduan dibuka dengan tiga langkah.

**Baru di 1.3.0** — Hasil identifikasi menampilkan nama yang umum dikenal, misalnya **Singkong**, dengan nama ilmiah di bawahnya. Nama berasal dari daftar bawaan dan berlaku juga untuk riwayat lama. Tampilan bahasa Inggris tidak berubah.

**Baru di 1.2.1** — Hasil dengan skor tertinggi di bawah 5% ditampilkan sebagai **Tanaman belum dikenali**. Sebelumnya gambar tanpa tanaman tetap diberi nama.

**Baru di 1.2.0** — Pilih **Kenali tanaman**, ambil satu foto, dan aplikasi langsung mencari jenisnya. Fitur ini juga tersedia di situs web lewat [kunci Pl@ntNet yang dibatasi per domain](#kunci-plntnet-untuk-situs-web).

**Baru di 1.1.0** — Atur [bahasa dan tema](#bahasa-dan-tema) di bilah atas. Pilih Bahasa Indonesia atau English, lalu gunakan tema Sistem, Terang atau Gelap. Pilihan ini tersedia di situs web, server lokal dan HTML mandiri.

**Baru di 1.0.1** — Kunci penyimpanan dan format cadangan tetap sama. Ikuti [panduan memperbarui TilikTunas](../README.id.md#memperbarui-tiliktunas) jika memakai versi sebelumnya.

**Baru di 1.0.0** — Coba [proyeksi panen](http://127.0.0.1:3000/#forecast/demo) dari lima tanggal pengukuran terakhir. Atur target luas atau berat pada tanaman sendiri. Buka hasil foto atas di Riwayat untuk melihat estimasi dari tanaman lain bila data cukup.

**Regresi berat** — [Estimasi berat](http://127.0.0.1:3000/#model) melatih model regresi linear dari hasil timbang dan luas foto atas di browser. Coba [simulasi selada](http://127.0.0.1:3000/#model/demo) atau baca [panduan pelatihan dan evaluasi](#estimasi-berat).

**Berat dan panen** — Pilih **Catat berat** di profil tanaman untuk menyimpan berat segar dan panen akhir. Buka [Dataset berat](http://127.0.0.1:3000/#dataset) untuk meninjau pasangan foto dan berat serta mengunduh CSV. Coba [simulasi](http://127.0.0.1:3000/#dataset/demo) atau baca [panduan berat dan panen](#berat-dan-panen).

**Timelapse dan perbandingan** — Buka [Kebun](http://127.0.0.1:3000/#garden), pilih tanaman dengan beberapa foto, lalu tekan **Timelapse** atau **Bandingkan foto**. Di bawah grafik pertumbuhan, buka ringkasan laju untuk melihat apakah pertumbuhan terukur melambat. [Panduan timelapse dan perbandingan](#timelapse-dan-perbandingan) menjelaskan cara membaca hasil dan mengunduh video lokal.

**Kebun Digital** — Buka [Kebun saya](http://127.0.0.1:3000/#garden) untuk membuat profil tanaman, mencatat perawatan dan melihat pertumbuhan. Jika kebun masih kosong, pilih **Lihat contoh kebun** untuk menjelajahi enam pengamatan simulasi. [Panduan Kebun Digital](#kebun-digital) menjelaskan cara menautkan foto dan mencadangkan data.

**Validasi ukuran** — Buka [Validasi](http://127.0.0.1:3000/#validation) untuk membandingkan ukuran dari foto dengan penggaris asli. Catat ID tanaman dan kondisi foto, tinjau selisih per metode, lalu unduh CSV. Jika belum ada pengukuran, coba **Lihat contoh laporan**. [Panduan uji lapangan](#validasi-pengukuran) menjelaskan cara membaca hasil.

**Mengukur dari foto** — Coba **Ukur dalam cm** di Alat lanjutan. Untuk foto sendiri, pilih **Ukur tanaman**. Gunakan [marker TilikTunas siap cetak](../output/pdf/Marker-TilikTunas.pdf) atau tandai dua titik pada penggaris di foto. TilikTunas mengestimasi lebar, panjang dan luas proyeksi area hijau. [Cara mengukur](#pengukuran-dalam-sentimeter) menjelaskan kalibrasi, penyimpanan dan keterbatasan. Seluruh proses ini berjalan di browser tanpa kunci API.

Kamera fisik dan layanan identifikasi dengan kunci asli masih perlu diuji. Akurasi pengukuran fisik belum divalidasi di lapangan. Model berat masih bersifat eksperimental. Prediksi pertumbuhan dan IoT masih dalam [rencana pengembangan](#10-roadmap-12-fase).

## Isi dokumen

- [1. Migrasi ke Codex](#1-migrasi-ke-codex)
- [2. Menjalankan aplikasi](#2-menjalankan-aplikasi)
- [3. Alur pengguna dan status fitur](#3-alur-pengguna-dan-status-fitur)
- [4. Arsitektur dan berkas](#4-arsitektur-dan-berkas)
- [5. Pengolahan foto dan visualisasi 3D](#5-pengolahan-foto-dan-visualisasi-3d)
- [6. Kontrak API](#6-kontrak-api)
- [7. Data dan privasi](#7-data-dan-privasi)
- [8. Pengujian dan pemecahan masalah](#8-pengujian-dan-pemecahan-masalah)
- [9. Prioritas menuju versi 1.0](#9-prioritas-menuju-versi-10)
- [10. Roadmap 12 fase](#10-roadmap-12-fase)
- [11. Rancangan pengukuran dan AI](#11-rancangan-pengukuran-dan-ai)
- [12. Pengembangan arsitektur dan data](#12-pengembangan-arsitektur-dan-data)
- [13. Referensi dan lisensi](#13-referensi-dan-lisensi)

## 1. Migrasi ke Codex

### Paket awal 0.1.0

Paket berisi sumber aplikasi, aset, pengujian, contoh konfigurasi, serta dokumen ini. Folder hasil ekstrak menjadi direktori kerja. Arsip tidak memuat `.env` pribadi, `node_modules`, akun, data browser, riwayat Git, konfigurasi model, atau transkrip percakapan. Belum ada repositori jarak jauh, instalasi di PC pengguna, atau deployment publik yang terkonfirmasi.

1. Ekstrak ke folder proyek yang kamu pilih. Pastikan `package.json`, `server.js`, `public`, dan `test` terlihat pada tingkat yang sama dengan README ini. Hindari membuka folder induk jika ada dua lapis folder setelah ekstraksi.
2. Di aplikasi desktop, pilih **Codex → Work in → This computer** dan buka folder tersebut sebagai proyek lokal. Periksa kembali direktori kerja di terminal. Gunakan `Get-Location` di PowerShell atau `pwd` di Linux dan macOS. Lihat [panduan lingkungan Codex](https://learn.chatgpt.com/docs/environments/modes) dan [proyek lokal](https://learn.chatgpt.com/docs/projects).
3. Jika menggunakan Codex CLI yang sudah terpasang, jalankan `codex` dari root proyek. Jika tersedia di akun, pilih **GPT-6.3 Astra** lewat pemilih model atau `codex -m gpt-6.3-astra`. Pengguna menginginkan kemampuan penalaran tertinggi yang tersedia untuk pekerjaan kompleks. Pilihan aktual bergantung pada akun dan klien. [Panduan model Codex](https://learn.chatgpt.com/docs/models) menjelaskan cara mengaturnya.
4. Jalankan aplikasi dan pengujian sebelum mengubah kode. Gunakan folder ini sebagai sumber utama. `TilikTunas.html` adalah hasil build yang bisa dibuat ulang.
5. Jika pengembangan akan dilacak dengan Git, periksa dulu apakah direktori sudah berada di dalam repositori. Gunakan repositori yang sesuai, tinjau `.gitignore` dan pastikan kredensial serta foto pribadi tidak masuk commit. Tidak diperlukan GitHub untuk menjalankan versi ini.

### Prompt migrasi awal 0.1.0 (arsip)

> Baca README.md TilikTunas sampai selesai dan periksa kode aktual di folder ini. Lanjutkan prototipe 0.1.0 yang sudah ada. Gunakan bahasa Indonesia yang ringkas saat melaporkan hasil. Fokus pertama adalah menjalankan aplikasi di komputer lokal, menguji API lokal dan build, serta memeriksa apakah Three.js benar-benar aktif atau Canvas yang berjalan. Pertahankan web responsif, kamera, unggah, tangkap layar, crop, riwayat, dan mode tanpa kunci. Jangan mencetak isi .env. Jangan kirim foto pribadi ke layanan luar untuk pengujian tanpa izin. Kerjakan prioritas menuju 1.0 di bagian 9, satu perubahan yang dapat diuji pada satu waktu. Jelaskan berkas yang berubah, tes yang lulus, batas pengujian, dan langkah berikutnya. Perbarui README jika perilaku berubah.

### Keputusan produk yang perlu dijaga

- Platform utama adalah **web** untuk komputer dan HP. Bahasa Indonesia menjadi pilihan awal dan pengguna bisa beralih ke bahasa Inggris. Kedua bahasa perlu tetap mudah digunakan lewat layar sentuh.
- Gunakan **Three.js** untuk visualisasi interaktif. Pertahankan jalur Canvas ketika modul atau WebGL tidak tersedia.
- Mulai dari satu individu tanaman per pemindaian. Identifikasi spesies, pengukuran individu, dan prediksi pertumbuhan memerlukan data yang berbeda.
- Tampilkan sumber hasil secara jelas. Foto contoh memiliki label bawaan, persentase hijau merupakan perhitungan gambar, dan hasil Pl@ntNet merupakan kandidat spesies.
- Dahulukan pemindai yang stabil. Masukkan matematika, computer vision, dan model yang dilatih sendiri secara bertahap. Skala fisik, pengamatan berulang, dan hasil timbangan perlu dikumpulkan sebelum membuat klaim ukuran atau berat.

## 2. Menjalankan aplikasi

### Pilih mode

| Kemampuan | HTML mandiri | Server tanpa kunci | Server dengan kunci valid |
|---|---|---|---|
| Bahasa Indonesia atau Inggris, tema Sistem, Terang atau Gelap | Ya | Ya | Ya |
| Contoh, unggah, crop, analisis warna | Ya | Ya | Ya |
| Kamera dan tangkap layar | Tergantung izin browser untuk file lokal | Tergantung perangkat dan izin | Tergantung perangkat dan izin |
| Riwayat lokal | Jika penyimpanan file lokal diizinkan | Ya | Ya |
| Visual 3D | Three.js tertanam bila tersedia saat build, dengan Canvas cadangan | Three.js lokal atau CDN, dengan Canvas cadangan | Sama |
| Segmentasi dan pengukuran | Ya, bila OpenCV.js tertanam saat build | Ya, bila dependensi terpasang | Sama |
| Identifikasi spesies foto pribadi | Tidak | Tidak | Ya, dengan internet dan kuota |
| Koneksi ke GBIF | Tidak | Tidak | Bila diperlukan untuk kandidat utama |

### Server lokal untuk pengembangan

Gunakan [Node.js](https://nodejs.org/en/download) **22.13 atau lebih baru** dan npm. Kode menggunakan ES modules, `fetch`, `FormData`, `Blob`, `process.loadEnvFile`, serta `node:test`. PHP, XAMPP, database, Python, GPU khusus, dan kunci OpenAI tidak dibutuhkan untuk versi 1.1.0.

Buka terminal di folder proyek dan jalankan perintah berikut.

```sh
node --version
npm --version
npm ci
npm test
npm run build
npm run test:ui
npm start
```

- `npm run test:ui` menggunakan Chrome atau Edge terpasang. Langkah ini opsional untuk menjalankan aplikasi. Gunakan `npm ci --omit=dev` bila hanya memerlukan server dan build.
- Buka [TilikTunas lokal](http://127.0.0.1:3000/). Terminal harus tetap terbuka. Hentikan server dengan `Ctrl+C`.
- Periksa [status server](http://127.0.0.1:3000/api/status). Tanpa kunci dan dengan instalasi Three.js yang berhasil, hasil yang diharapkan ialah `{"ready":false,"local":true}`.
- Di Windows, `Jalankan-TilikTunas.cmd` memeriksa keberadaan Node, mencoba memasang dependensi bila berkas Three.js atau OpenCV.js tidak ditemukan, lalu menjalankan server. Skrip tidak memasang Node, membuka browser, atau memindahkan sesi Codex secara otomatis.
- Jika npm diblokir jaringan, `node server.js` tetap bisa berjalan. Three.js akan dicoba melalui CDN bila paket lokal tidak ditemukan. Canvas tetap tersedia tanpa jaringan. Berkas `package-lock.json` menyimpan versi pasti Three.js, OpenCV.js dan alat uji browser. Jika OpenCV.js tidak tersedia, fitur lain termasuk Sorot hijau tetap dapat digunakan.
- Server hanya mendengarkan di `127.0.0.1`. Alamat tersebut di HP mengacu ke HP itu sendiri. Untuk menguji kamera HP, siapkan alamat HTTPS yang dapat dijangkau perangkat dengan akses terbatas. Lihat [persyaratan kamera](https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getUserMedia) dan [berbagi layar](https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getDisplayMedia).

### Mengaktifkan identifikasi foto pribadi

1. Dapatkan kunci dari [Pl@ntNet](https://my.plantnet.org/).
2. Salin `.env.example` menjadi `.env` di direktori yang sama dengan `server.js`. Jika `.env` sudah ada, perbarui hanya pengaturan yang diperlukan.

**PowerShell**

```powershell
if (-not (Test-Path -LiteralPath .env)) {
    Copy-Item -LiteralPath .env.example -Destination .env
}
```

**Linux atau macOS**

```sh
test -f .env || cp .env.example .env
```

3. Isi nilai kosong setelah tanda sama dengan pada baris pertama. Simpan kunci hanya di server.

```dotenv
PLANTNET_API_KEY=
PORT=3000
```

4. Mulai ulang server dan muat ulang halaman. Jika porta diubah, gunakan alamat yang sesuai. Server membaca konfigurasi saat proses dimulai. Browser membaca status saat halaman dimuat.
5. Unggah satu foto tanaman. Pilih **Kenali tanaman** setelah memeriksa area gambar yang akan dikirim. `ready: true` menunjukkan kunci terisi. Validitas dan kuota baru diketahui saat layanan merespons.

### Membuat versi web

```sh
npm run build:web
```

Perintah mengisi folder `dist/` dengan situs statis yang bisa disajikan dari subfolder mana pun. Setiap push ke `main` membangun dan menayangkannya di [projects.xhmrnz.me/tiliktunas](https://projects.xhmrnz.me/tiliktunas/) lewat `.github/workflows/pages.yml`, yang menyalin `dist/` ke folder `tiliktunas` di repositori [projects](https://github.com/xhmrnz/projects). Versi ini tidak memanggil `/api/status` atau `/api/identify`. OpenCV.js baru diunduh saat segmentasi pertama kali dibuka.

#### Kunci Pl@ntNet untuk situs web

Browser memanggil Pl@ntNet langsung, jadi kunci ikut termuat di halaman dan bisa dibaca pengunjung. Pl@ntNet [mendukung cara ini](https://my.plantnet.org/doc/getting-started/introduction) dengan membatasi asal permintaan.

1. Di [pengaturan kunci API](https://my.plantnet.org/settings/api-key), centang **expose my API key**.
2. Di **Authorized domains**, isi `https://projects.xhmrnz.me` tanpa path. Tambahkan domain lain jika alamat situs berubah.
3. Simpan kunci sebagai secret `PLANTNET_API_KEY` di repositori GitHub, lalu jalankan ulang workflow **Publish website**. Tanpa secret ini, situs tetap terbit dan tombol **Kenali tanaman** tidak ditampilkan.

Setelah kunci dibuka, Pl@ntNet menolak permintaan dari server kecuali alamat IPv4 server tercantum di **Authorized IPs**. Ini juga berlaku untuk `npm start` di komputer lokal. Kuota gratis 500 identifikasi per hari dipakai bersama oleh semua pengunjung.

Riwayat dan Kebun tersimpan per alamat situs. Ekspor kedua cadangan JSON sebelum pindah ke alamat lain.

### Membuat demo satu file

```sh
node build.js
```

Perintah menghasilkan `TilikTunas.html` di direktori kerja. Untuk nama lain gunakan `node build.js demo-lokal.html`. Skrip menanam HTML, CSS, JavaScript aplikasi, gambar, font, dan teks lisensi. Jika paket Three.js sudah terpasang, skrip juga menanam modul yang diperkecil dan teks lisensi MIT. Versi tersebut mendukung WebGL tanpa internet. Jika paket belum ada saat build, visual mencoba CDN dan tetap dapat berjalan dengan Canvas. Versi ini melewati pemeriksaan status server walaupun file disajikan oleh server statis. Untuk memakai Pl@ntNet, buka halaman utama dari `npm start`.

Build menanam PDF marker sehingga bisa diunduh saat luring. Saat dependensi tersedia, build juga menanam kode OpenCV.js terkompresi gzip, worker dan lisensi. Buka demo di Chrome atau Edge terbaru dengan dukungan WebAssembly, Web Worker dan `DecompressionStream`. Kode OpenCV.js didekompresi saat tampilan segmentasi dibuka.

## 3. Alur pengguna dan status fitur

### Bahasa dan tema

- **Bahasa** — Buka ikon bola dunia berlabel **ID** atau **EN**. Pilih **Bahasa Indonesia** (bawaan) atau **English**. Halaman dimuat ulang pada rute yang sama. Misalnya, jika sedang membuka `#model/demo`, Anda tetap berada di simulasi model. Label, format angka dan tanggal mengikuti bahasa yang dipilih. Nama tanaman, catatan dan nilai pengukuran yang sudah disimpan tetap utuh.
- **Saat memindai** — Jika peringatan muncul, batalkan pergantian bahasa untuk melanjutkan pemindaian. Simpan hasilnya dahulu. Jika Anda melanjutkan pergantian bahasa, pemindaian yang belum disimpan akan hilang.
- **Tema** — Buka ikon monitor, matahari atau bulan. **Sistem** (*System*, bawaan) langsung mengikuti perubahan tampilan perangkat. **Terang** (*Light*) dan **Gelap** (*Dark*) mempertahankan pilihan Anda meskipun tema perangkat berubah. Mengganti tema tidak memuat ulang halaman.

Browser menyimpan pilihan di perangkat bila penyimpanan situs diizinkan. Lihat [penyimpanan preferensi](#penyimpanan-preferensi) untuk rincian. Langkah berikut menggunakan label Bahasa Indonesia.

### Uji cepat tanpa API

1. Buka **Kenali**. Pratinjau awal menampilkan Monstera. Pilih **Visual 3D**, seret untuk memutar, perbesar tampilan, lalu kembali ke **Foto 2D**.
2. Pilih contoh **Selada**. Hasil seharusnya menampilkan *Lactuca sativa*, famili Asteraceae, persentase hijau, dan penanda **Contoh**. Tidak ada panggilan identifikasi. Tekan **Sorot hijau** untuk melihat bagian gambar yang dihitung dan tekan sekali lagi untuk kembali.
3. Tekan **Jadikan favorit**, buka **Riwayat** dan aktifkan **Favorit**, lalu buka ulang kartu. Semua hasil sudah otomatis tersimpan di Riwayat. Tombol ini hanya mengubah penanda favorit. **Hapus** meminta konfirmasi dan menghapus catatan dari kedua daftar.
4. Pilih **Pindai lagi**. Unggah `public/sample0.webp` sebagai file biasa. Pilih **Potong foto**, atur kotak, lalu **Gunakan potongan**. Periksa resolusi. **Foto awal** mengembalikan gambar sebelum crop.
5. Pilih **Simpan analisis warna**. Hasil diberi label **Lokal** dan otomatis masuk Riwayat. File contoh yang diunggah manual mengikuti alur foto pribadi dan tidak otomatis diberi nama Monstera.
6. Buka **Riwayat**, cari nama ilmiah atau famili dan pilih sumber. Coba **Ekspor** untuk membuat cadangan lokal. Impor file yang sama dua kali untuk memeriksa bahwa catatan tidak digandakan.
7. Pada contoh Selada, buka **Ukur tanaman dan detail lain**, lalu pilih **Segmentasi** dan **Simpan ke riwayat**. Buka kembali catatan untuk melihat rincian di **Area terpilih**.

8. Dari halaman awal, buka **Alat lanjutan → Ukur dalam cm**. Periksa bahwa keempat sudut marker ditandai, lalu ubah panjang sisi dari 5 menjadi 2,5 cm. Lebar dan panjang menjadi separuh, sedangkan luas menjadi seperempat. Simulasi tidak menambah riwayat.
9. Buka **Alat lanjutan → Validasi ukuran → Lihat contoh laporan** bila belum ada foto pribadi yang terukur. Enam pengukuran simulasi menghasilkan MAE 0,57 cm setelah pembulatan. Pilih satu metode dan periksa perubahan jumlah foto, lalu tutup contoh.
10. Masuk ke **Kebun**. Saat belum ada tanaman, buka **Lihat contoh kebun**. Pilih luas proyeksi dan pindahkan penanda di grafik. Tutup contoh dan periksa bahwa Kebun serta Riwayat tetap seperti semula.
11. Pada contoh kebun, pilih **Timelapse**. Putar, jeda dan pilih foto dengan tombol panah. Coba **Bandingkan → Geser batas**. Kembali ke grafik, pilih lebar dan buka keterangan laju. Enam pengamatan ini adalah simulasi.
12. Di **Alat lanjutan → Estimasi berat**, pilih **Coba simulasi**. Bandingkan prediksi regresi dengan rata-rata di grafik. Masukkan 180 cm² lalu coba 250 cm² untuk memeriksa batas rentang simulasi.

### Peta antarmuka

| Area | Perilaku saat ini |
|---|---|
| Bilah atas | Pilihan bahasa (`#language`) dan tema (`#theme`) dapat diakses dengan sentuhan atau keyboard. |
| Kenali · `#scan` | Pratinjau, panel sumber, tiga contoh, garis pindai dekoratif dan tombol perbesar. Escape menutup tampilan yang diperbesar. |
| Kamera | Meminta akses video tanpa audio, mengutamakan kamera belakang, mencoba lebar 1.920 px. Penggantian kamera bergantung pada perangkat. |
| Tangkap layar | Meminta sumber melalui dialog browser dan mengambil satu frame setelah tombol ditekan. Sumber dapat dihentikan oleh pengguna. |
| Unggah | Klik pemilih berkas atau tarik satu file. Bila beberapa file dijatuhkan, hanya file pertama yang dibaca. |
| Tinjau gambar | Resolusi, persentase hijau, pemotongan, pemulihan foto awal, analisis lokal dan identifikasi bila tersedia. |
| Segmentasi | Kontur, latar transparan, masker, perbandingan geser, ukuran dalam piksel dan distribusi warna. |
| Ukur tanaman | Metode ArUco dan dua titik, penggaris interaktif, ukuran dalam cm dan pembanding penggaris fisik. |
| Hasil | Nama, nama ilmiah, famili jika tersedia, persentase hijau, skor jika tersedia, kandidat alternatif serta tautan GBIF bila ada ID. |
| Riwayat · `#history` | Pencarian nama atau famili, filter sumber, cadangan JSON dan pemulihan catatan. Entri terbaru muncul lebih dahulu. |
| Favorit · `#saved` | Penyaring di Riwayat. Alamat lama tetap berfungsi. Belum ada akun atau sinkronisasi. |
| Kebun · `#garden` | Profil individual, tanggal tanam, jadwal perawatan, galeri foto dan grafik ukuran. |
| Dataset berat · `#dataset` | Periksa pasangan foto dan berat, saring penimbangan dan ekspor CSV. |
| Estimasi berat · `#model` | Latih regresi per spesies dan bagian, tinjau galat, perkirakan berat dan ekspor model. |
| Alat lanjutan · `#tools` | Pintu masuk ke simulasi pengukuran, segmentasi, validasi, dataset, model berat dan proyeksi panen. |
| Validasi · `#validation` | Isi pengukuran pembanding dan kondisi foto. Saring hasil menurut ID, metode, ukuran atau sudut. Tinjau ringkasan dan unduh CSV. |
| Panduan | Cara mengambil foto, arti visualisasi, alur pengiriman gambar, dan penyimpanan data. |

Kamera dan layar menyediakan **pratinjau langsung**. Aplikasi memproses gambar diam pilihan pengguna. Belum ada pengenalan berulang per frame, unggah video rekaman, atau pelacakan banyak tanaman sekaligus.

### Kebun Digital

1. Buka **Kebun → Tambah tanaman**. Beri nama yang mudah dikenali dan isi tanggal tanam. Nama spesies, lokasi, media dan jeda perawatan bersifat opsional. Profil memiliki ID tetap walaupun namanya berubah. Dua pot dengan spesies dan nama yang sama tetap memiliki riwayat terpisah.
2. Buka profil lalu pilih **Pindai tanaman ini**. Ambil atau unggah foto, pilih **Ukur tanaman**, kalibrasi dengan marker atau penggaris, lalu pilih **Gunakan hasil** dan **Simpan analisis**. Tekan **Tautkan ke tanaman** dan periksa tanggal serta sudut foto. Pemindaian tetap masuk Riwayat jika penautan dibatalkan.
3. Untuk foto yang sudah ada, gunakan **Tautkan foto** di profil atau **Tambah ke Kebun** pada hasil pribadi. Foto tanpa ukuran langsung ditautkan saat kamu membuat tanaman baru dari hasil itu. Satu pemindaian hanya dapat terhubung ke satu tanaman pada satu waktu. Pilih foto di galeri untuk mengoreksi tanggal atau sudut, membuka hasil, atau melepas tautan. Untuk memindahkan foto ke tanaman lain, lepas dulu tautan lama. Foto tanpa ukuran tetap bisa disimpan di galeri.
4. Gunakan foto **Atas** untuk lebar, panjang dan luas proyeksi. Pertahankan arah marker dan metode kalibrasi saat mengulang foto. Untuk tinggi, gunakan foto **Samping** yang memiliki jarak penggaris terkalibrasi. Centang konfirmasi hanya bila kedua titik menandai pangkal dan pucuk. **Lainnya** menyimpan foto di galeri tanpa menyertakan ukurannya di grafik.
5. Pilih ukuran pada panel **Pertumbuhan**. Geser atau pilih titik, gunakan tombol tanggal, atau gunakan tombol panah pada keyboard. Titik memakai tanggal pengamatan yang kamu masukkan. Beberapa ukuran sejenis pada hari yang sama dirata-ratakan. Perubahan adalah selisih nilai terakhir dan pertama. Laju harian membagi selisih itu dengan jumlah hari kalender di antara keduanya. Kedua angka baru muncul setelah ada dua tanggal yang berbeda. Grafik memakai hasil pengukuran TilikTunas. Angka penggaris fisik dari Validasi tetap menjadi data pembanding.
6. Tekan **Catat** di panel Perawatan untuk menambah penyiraman atau pemupukan. Pilih catatan untuk mengubah atau menghapusnya. Interval 1–365 hari dihitung dari tanggal perawatan terakhir pada jenis yang sama atau dari tanggal tanam jika belum pernah dicatat. Kosongkan atau isi 0 untuk menonaktifkan pengingat. Gunakan filter **Perlu perawatan** untuk jadwal hari ini dan yang sudah lewat. Jadwal tampil saat aplikasi dibuka, tanpa pemberitahuan sistem.
7. Menghapus profil akan menghapus catatan perawatan dan melepas tautan galeri. Foto dan hasil pengukuran di Riwayat tetap ada. Menghapus hasil dari Riwayat membuat fotonya tidak tersedia di Kebun. Pulihkan dari cadangan Riwayat atau lepas tautan yang sudah tidak dipakai.

### Timelapse dan perbandingan

**Pemutaran.** Tautkan setidaknya dua foto pribadi ke satu profil. TilikTunas mengurutkan foto yang tersedia berdasarkan tanggal pengamatan. Untuk tanggal sama, pemindaian yang lebih awal tampil lebih dulu. Tombol **Timelapse** membuka penampil dengan kontrol putar, jeda, foto sebelumnya, foto berikutnya, penggeser waktu dan opsi ulang. Pilih satu sudut untuk menjaga konsistensi tampilan atau **Semua sudut** untuk meninjau seluruh galeri. Setiap foto ditampilkan selama 0,25 sampai 2 detik sesuai pengaturan. Jarak hari sebenarnya tetap terlihat di panel pengamatan. Foto yang hilang dari Riwayat dilewati hingga dipulihkan.

**Bandingkan foto.** Pilih dua pengamatan pada tanggal berbeda dengan sudut yang sama. Jika ada beberapa foto pada satu tanggal, nomor tambahan membedakannya. Pilih **Geser batas** untuk menumpuk dua foto. Tarik garis pemisah atau gunakan tombol panah untuk mengatur bagian foto yang terlihat. Pilih **Berdampingan** untuk mengembalikan tampilan. Foto ditampilkan sesuai rasio aslinya tanpa penyelarasan otomatis. Pertahankan posisi kamera, orientasi marker dan jarak pemotretan saat mengulang pengukuran.

Perbandingan memakai dua foto yang dipilih. Grafik pertumbuhan memakai rata-rata harian. Lebar, panjang dan luas proyeksi memerlukan foto dari atas. Tinggi memerlukan dua foto samping dengan garis tinggi yang telah dikonfirmasi. Foto tanpa ukuran dan sudut lainnya dapat ditinjau secara visual. Jika metode kalibrasi berbeda atau area hijau menyentuh tepi, TilikTunas menahan perhitungan perubahan dan menampilkan alasannya. Perubahan relatif memakai nilai foto awal sebagai penyebut. Rata-rata per hari membagi selisih dengan jarak tanggal kalender.

**Video lokal.** Pilih **Unduh WebM** di penampil timelapse. Ekspor memakai pratinjau foto tersimpan dari filter aktif, tanggal, sudut dan nomor urut. Video 960 × 720 tanpa suara memuat satu putaran dengan kecepatan yang dipilih. Browser memerlukan dukungan perekaman kanvas dan WebM. Selama ekspor, pertahankan tab aktif. Menutup penampil, beralih tab atau memilih **Batalkan ekspor** menghentikan perekaman. Waktu pembuatan mencakup persiapan perekam dan pemutaran foto. Video contoh diberi tanda simulasi. Periksa privasi foto dan tanggal sebelum membagikan video.

### Menilai perubahan laju

Di panel **Pertumbuhan**, pilih jenis ukuran dan buka ringkasan di bawah grafik. TilikTunas memakai lima tanggal pengukuran terbaru untuk ukuran itu. Jika ada beberapa ukuran yang memenuhi syarat pada tanggal yang sama, TilikTunas menghitung satu rata-rata harian. Laju pertama adalah kemiringan garis regresi linear untuk tanggal pertama sampai ketiga. Laju kedua memakai tanggal ketiga sampai kelima. Keduanya memakai jarak hari kalender, termasuk saat jeda antarobservasi berbeda.

Penanda perlambatan muncul saat laju pertama positif dan laju kedua turun sedikitnya 25%. Jika laju kedua negatif, TilikTunas menandai ukuran yang menurun. Perbandingan ditunda jika tanggal belum cukup, metode kalibrasi bercampur atau tidak dikenal, area menyentuh tepi foto, atau data tidak valid. Jika laju awal nol atau negatif, TilikTunas menampilkan kondisi tersebut tanpa menghitung persentase perlambatan.

Ambang 25% merupakan aturan awal produk. Keandalannya pada tanaman asli belum divalidasi. Periksa kembali kondisi foto, metode ukur dan perubahan bentuk tajuk. Penanda ini tidak menentukan penyebab perubahan atau kesehatan tanaman.

### Berat dan panen

1. Foto tanaman **sebelum** panen. Kalibrasi ukuran dan tautkan hasil ke profil yang benar. Periksa tanggal pengamatan dan pilih sudut **Atas**. Untuk tinggi, tambahkan foto **Samping** pada hari yang sama dengan garis pangkal ke pucuk yang sudah dikonfirmasi.
2. Timbang bagian tanaman yang dipilih tanpa pot, media dan air bebas. Di profil, pilih **Catat berat**. Isi tanggal, jam lokal bila tersedia, berat segar dalam gram dan bagian yang ditimbang. Gunakan koma atau titik sebagai tanda desimal tanpa pemisah ribuan. TilikTunas menerima lebih dari 0 hingga 1.000.000 g.
3. Pilih sendiri foto atas dan, jika ada, foto samping dari tanaman serta tanggal yang sama. Periksa pratinjau. Berat boleh disimpan tanpa foto. Pilih catatan dari profil atau laporan untuk memperbaiki pasangan, mengubah angka, atau menghapus catatan.
4. Setiap tanaman memiliki paling banyak satu catatan per hari. Gunakan **Panen akhir** hanya untuk panen terakhir. Umur pada profil berhenti pada hari panen, pengingat perawatan berhenti dan penimbangan setelah tanggal itu ditolak. Catatan hari sebelumnya masih dapat ditambahkan. Menghapus atau membatalkan tanda panen akhir mengaktifkan kembali jadwal yang telah diatur.
5. Buka [Dataset berat](http://127.0.0.1:3000/#dataset) dari Alat lanjutan. Saring spesies, bagian tanaman, tahap dan status. Jumlah tanaman unik dan grafik hanya memakai baris siap ekspor. Total berat panen menjumlahkan semua panen akhir yang sesuai filter, termasuk yang belum memiliki foto. Ganti sumbu mendatar untuk membandingkan berat dengan luas, lebar, tinggi atau umur. Arahkan penunjuk, pilih titik atau gunakan Tab untuk membaca nilainya.

[Contoh simulasi](http://127.0.0.1:3000/#dataset/demo) memuat 10 contoh, termasuk dua yang belum siap. Contoh tidak disimpan atau disertakan dalam ekspor. Grafik menunjukkan hasil pengamatan. Gunakan **Estimasi berat** untuk mencoba model pada data contoh yang sama.

#### CSV berat segar

**Unduh CSV** menyertakan satu baris per penimbangan berstatus **Siap ekspor** sesuai filter. Foto atas harus tersedia, terkalibrasi dan mempunyai lebar, panjang serta luas positif. Bila foto samping dipilih, foto tersebut juga harus terkalibrasi dan memiliki tinggi yang dikonfirmasi. Hasil yang menyentuh tepi bingkai, foto hilang, foto contoh atau pasangan yang tidak cocok tidak disertakan. Foto yang dilepas dari galeri tidak menghapus angka timbangan. Pulihkan foto yang hilang dari cadangan Riwayat atau pasangkan ulang melalui catatan berat.

Berkas `tiliktunas-dataset-berat-YYYY-MM-DD.csv` memakai UTF-8 dengan BOM, pemisah koma dan desimal titik. Kolom kosong berarti nilai tidak tersedia. Foto, nama panggilan tanaman, lokasi, catatan pribadi dan angka acuan validasi tidak ikut diekspor. Periksa ID, tanggal, spesies dan media sebelum berbagi berkas.

| Kolom versi 1 | Arti |
|---|---|
| `dataset_version`, `plant_id`, `weight_id` | Versi skema serta ID tetap tanaman dan penimbangan |
| `date`, `time_local`, `species`, `medium`, `age_days` | Hari timbang, jam lokal opsional, spesies, media dan umur sejak tanggal tanam dalam hari kalender |
| `top_scan_id`, `top_source`, `top_method`, `top_reference_cm` | ID, sumber analisis, metode kalibrasi dan panjang acuan foto atas |
| `side_scan_id`, `side_source`, `side_method`, `side_reference_cm` | Data yang sama untuk foto samping bila dipilih |
| `width_cm`, `length_cm`, `area_cm2`, `height_cm` | Lebar, panjang dan luas proyeksi dari atas serta tinggi opsional dari samping |
| `yellow_green_pct`, `green_pct`, `blue_green_pct` | Persentase piksel per kelompok warna terhadap area hasil segmentasi foto atas |
| `light`, `camera_distance_cm` | Keterangan cahaya dan jarak kamera foto atas bila dicatat |
| `part`, `harvest`, `weight_g` | Tajuk tanpa akar (`shoot`), tanaman beserta akar (`whole`) atau bagian lain (`other`), penanda panen akhir (1 atau 0), dan berat segar aktual dalam gram |

Untuk eksperimen, pilih satu bagian tanaman dengan prosedur timbang yang konsisten. Gunakan `weight_g` sebagai target, pisahkan data latih dan uji menurut `plant_id` dan keluarkan ID dari masukan model. Jangan menyalin berat panen ke foto hari sebelumnya. Periksa kualitas foto dan timbangan di lapangan sebelum menilai akurasi. Status siap ekspor hanya menunjukkan bahwa pasangan lolos pemeriksaan aplikasi.

### Estimasi berat

Buka **Alat lanjutan → Estimasi berat**. [Simulasi selada](http://127.0.0.1:3000/#model/demo) memakai delapan contoh siap ekspor dari laporan simulasi. Angka contoh terpisah dari Kebun pengguna. Simulasi tidak menulis ke penyimpanan atau menyediakan unduhan model.

#### Melatih model lokal

1. Siapkan sedikitnya **lima tanaman berbeda** untuk satu spesies dan satu bagian timbang. Ambang ini dipilih untuk percobaan awal aplikasi dan tidak menjamin kecukupan data penelitian. Pakai satu profil untuk satu tanaman sepanjang pengamatan. Pastikan ejaan spesies konsisten, termasuk huruf besar dan kecil.
2. Ikuti [panduan penimbangan](#berat-dan-panen). Model memakai semua pasangan siap ekspor dalam Kebun yang sesuai dengan pilihan di halaman estimasi. Filter pada laporan dataset tidak dibawa ke pelatihan. Catatan tanpa spesies atau dengan bagian **Bagian lain** dilewati. Pisahkan tajuk tanpa akar dari tanaman beserta akar.
3. Pilih spesies dan bagian, lalu tekan **Latih model**. Browser menghitung regresi linear kuadrat terkecil langsung dari data lokal. Fitur tunggalnya luas proyeksi foto atas dalam cm². Targetnya berat segar dalam gram. ID, nama, umur, tanggal, status panen, tinggi dan nilai acuan validasi tidak dipakai sebagai masukan regresi.
4. Periksa hasil uji silang. Gunakan **Coba estimasi** jika model memenuhi syarat. Pilih foto atas terkalibrasi dari tanaman baru dengan spesies yang sama atau masukkan luas secara manual. Pemilih foto mengecualikan tanaman yang masuk pelatihan, tanggal yang sudah ditimbang, foto tanpa kalibrasi dan tanaman yang menyentuh tepi foto. Saat mengetik luas sendiri, periksa spesies, bagian dan sumber pengukuran secara mandiri.
5. Hasil prediksi tidak mengisi catatan timbangan. Model hanya aktif selama halaman ini dibuka dan perlu dilatih kembali setelah berpindah halaman, mengganti pilihan atau memperbarui Kebun. Gunakan **Unduh model JSON** untuk menyimpan parameter hasil latihan. Pelatihan dan estimasi juga tersedia di HTML luring.

#### Membaca hasil uji silang

Setiap putaran mengeluarkan satu ID tanaman beserta **seluruh tanggal pengamatannya**. TilikTunas menghitung regresi dan rata-rata berat dari data yang tersisa, lalu membandingkan keduanya dengan angka timbangan tanaman yang dikeluarkan. Setiap penimbangan diuji sekali. Metrik dihitung dari seluruh prediksi uji sehingga tanaman dengan lebih banyak penimbangan menyumbang lebih banyak baris. Nilai uji tidak dipotong ke rentang latih.

| Ukuran | Makna |
|---|---|
| MAE regresi (g) | Rata-rata selisih mutlak prediksi dan timbangan |
| MAE acuan (g) | Galat jika setiap tebakan memakai rata-rata berat data latih putaran tersebut |
| RMSE (g) | Akar rata-rata kuadrat selisih. Nilainya lebih peka terhadap selisih besar |
| R² | Satu dikurangi rasio jumlah kuadrat selisih terhadap jumlah kuadrat deviasi berat aktual dari rata-rata keseluruhan. Dapat bernilai negatif dan kosong saat semua berat sama |

Pada grafik, sumbu mendatar menunjukkan berat aktual dan sumbu tegak menunjukkan perkiraan. Garis putus-putus berarti keduanya sama. Pilih **Regresi linear** atau **Rata-rata** untuk membandingkan metode. Klik titik atau pindahkan fokus dengan Tab. Grafik menampilkan hingga 200 titik, sedangkan rincian tabel dan metrik mencakup seluruh baris.

Estimasi memakai garis yang dihitung ulang dari semua pasangan terpilih. TilikTunas menahan estimasi dan ekspor jika data terlalu sedikit, luas tidak cukup bervariasi untuk setiap putaran, kemiringan garis tidak positif, atau MAE regresi tidak lebih kecil daripada MAE acuan. TilikTunas juga menolak luas di luar rentang latih dan perkiraan yang tidak positif.

**Batas evaluasi** — Uji silang ini dipakai untuk menyaring model awal. MAE bukan selang kepercayaan tiap tanaman. Verifikasi hasil dengan timbangan pada tanaman dan periode tanam baru yang belum dipakai dalam percobaan. Prototipe belum mengendalikan perbedaan kultivar, lingkungan, kamera, kalibrasi atau metode panen. Belum ada akurasi lapangan yang dapat diklaim.

#### Model JSON versi 1

Berkas `tiliktunas-model-berat-YYYY-MM-DD.json` berformat `flora-linear-weight`. Bagian `model` menyimpan spesies, bagian, batas luas, intersep dan kemiringan garis. Fitur `area_cm2` dan target `weight_g` memakai satuan asli dengan `preprocessing` bernilai `identity`. Berkas mencantumkan jumlah tanaman dan penimbangan, metode evaluasi `leave-one-plant-out`, metrik model serta pembanding. Berkas tidak memuat foto, ID individu, lokasi, catatan atau daftar hasil timbang. Periksa isian spesies sebelum membagikan berkas.

Untuk menggunakan hasil ekspor di JavaScript, muat [model-core.js](../public/model-core.js) terlebih dahulu. Contoh berikut mengasumsikan `json` berisi teks dari ekspor TilikTunas. Halaman aplikasi belum menyediakan impor model.

```js
const report = JSON.parse(json);
if (report.format === 'flora-linear-weight' && report.version === 1) {
  const grams = FloraModel.predict(report, 180);
  console.log(grams === null ? 'Periksa rentang luas' : grams);
}
```

### Proyeksi panen dan hasil pindai

1. Tautkan foto atas ke satu profil tanaman. Ambil pengukuran pada lima tanggal berbeda dengan kalibrasi manual atau marker yang sama jenisnya. Pilih foto utuh. TilikTunas merata-ratakan ukuran sejenis pada tanggal yang sama.
2. Di **Kebun → Profil tanaman → Proyeksi panen**, pilih luas proyeksi dalam cm², berat tajuk tanpa akar atau berat beserta akar dalam gram. Masukkan nilai positif dan pilih **Simpan target**. Batas luas 10.000.000 cm² dan batas berat 1.000.000 g. Tombol **Hapus target** menghapus sasaran tanpa mengubah foto maupun penimbangan. Simulasi hanya mengizinkan percobaan luas tanpa menyimpan data.
3. Panel menampilkan luas aktual terakhir, laju per hari dan ringkasan kesalahan dua proyeksi terdahulu. Garis utuh menunjukkan pengamatan, garis putus-putus menunjukkan proyeksi dan titik jingga mengikuti tanggal pilihan. Gunakan penggeser untuk memeriksa hari lain. Jangka proyeksi dihitung dari foto terakhir dan dibatasi oleh rentang lima pengamatan serta maksimal 14 hari.
4. Untuk memperkirakan berat langsung, buka hasil foto atas melalui **Riwayat** atau **Galeri foto → Buka hasil** setelah menautkannya ke profil berspesies. Pilih bagian tanaman. Jika sudah ditimbang pada tanggal itu untuk bagian yang dipilih, baca angka aktual. Bila belum, TilikTunas mencoba model dari tanaman lain. Ini juga prinsip yang dipakai untuk mengubah target gram menjadi luas yang diperlukan.
5. Setelah panen terakhir, pilih **Catat berat** dan tandai **Panen akhir**. Panel proyeksi disembunyikan dan pengingat berhenti. Catatan berat dan foto tetap tersedia.

#### Batas metode

TilikTunas menghitung kemiringan garis kuadrat terkecil terhadap selang hari kalender. Rumus proyeksi dari luas terakhir adalah `A(t + d) = A(t) + d × laju`. Pengamatan keempat diuji dengan tiga data terdahulu, kemudian pengamatan kelima diuji dengan empat data terdahulu. Galat yang ditampilkan adalah rata-rata dua selisih mutlak dalam cm². Nilai ini bersifat diagnostik dan tidak menyatakan rentang kepercayaan.

Laju lima tanggal dan laju tiga tanggal terakhir harus sama-sama positif. TilikTunas menahan tanggal baru jika data kedaluwarsa, metode bercampur, foto menyentuh tepi atau target berada di luar jangka proyeksi. Target yang telah terlewati perlu diperiksa kembali. Target gram memerlukan regresi layak yang dilatih tanpa satu pun tanggal dari tanaman aktif. TilikTunas menghitung `luas_target = (gram_target − intersep) / kemiringan` dan memeriksa rentang luas latih. Waktu mencapai target ukuran tidak menentukan kematangan biologis.

### Contoh bawaan

| Aset | Nama | Nama ilmiah | Famili |
|---|---|---|---|
| `sample0.webp` | Monstera | *Monstera deliciosa* | Araceae |
| `sample1.webp` | Selada | *Lactuca sativa* | Asteraceae |
| `sample2.webp` | Tomat | *Solanum lycopersicum* | Solanaceae |

`plant.webp` adalah ilustrasi Monstera dalam pot pada layar awal. Seluruh gambar bawaan dibuat untuk demo. Jangan memasukkannya sebagai data observasi lapangan, label berat, atau bukti akurasi pengenal spesies.

## 4. Arsitektur dan berkas

Aplikasi memakai HTML, CSS, JavaScript biasa dan server HTTP bawaan Node.js. Server menyajikan aset dan menyimpan kunci Pl@ntNet di sisi server. Situs web memanggil Pl@ntNet langsung dari browser. Browser mengelola kamera, pemotongan, visualisasi, dan riwayat. Tidak ada proses training saat aplikasi dijalankan.

```mermaid
flowchart TD
    A["Kamera, file atau layar"] --> B["JPEG dan crop opsional"]
    B --> C["Tinjau foto dan piksel hijau"]
    C --> D["Simpan analisis lokal"]
    C --> E["Pilih identifikasi"]
    E --> F["Server Node.js, atau browser di situs web"]
    F --> G["Pl@ntNet"]
    G --> H{"ID GBIF utama ada?"}
    H -->|Tidak| I["Cocokkan nama di GBIF"]
    H -->|Ya| J["Hasil identifikasi"]
    I --> J
    K["Contoh berlabel"] --> L["Hasil contoh"]
    D --> M["Riwayat browser"]
    J --> M
    L --> M
    M --> N["Filter Favorit"]
    C --> O["Visual 3D opsional"]
    C --> P["Segmentasi lokal dengan OpenCV.js"]
    P --> Q["PNG atau ringkasan untuk riwayat"]
```

### Peta kode

| Berkas relatif terhadap root | Tanggung jawab dan titik masuk |
|---|---|
| [package.json](../package.json) | `tiliktunas` versi 1.6.0. Skrip `start`, `build`, `build:web`, `test`, `test:ui`. Three.js 0.170.0, `@techstark/opencv-js` 5.0.0-release.1 dan Playwright Core untuk pengujian. |
| [server.js](../server.js) | Membaca konfigurasi, menyediakan aset dan API, memeriksa JPEG dan meneruskannya ke `plantnet-core.js`. Mengekspor `server` agar tes bisa memilih porta sementara. |
| [build.js](../build.js) | Membuat HTML mandiri melalui penggantian pola di HTML dan CSS. Periksa build lagi jika nama file, susunan tag, atau format URL font berubah. |
| [build-web.js](../build-web.js) | Membuat situs statis di `dist/` dengan pustaka lokal, penanda PDF dan lisensi. |
| [Jalankan-TilikTunas.cmd](../Jalankan-TilikTunas.cmd) | Peluncur Windows untuk instalasi dependensi dan server. |
| [.env.example](../.env.example) dan [.gitignore](../.gitignore) | Contoh konfigurasi tanpa kunci. Pengecualian awal mencakup `node_modules/`, `.env`, serta hasil `TilikTunas.html`. |
| [public/index.html](../public/index.html) | Navigasi, tampilan foto/video, wadah visual 3D, panel dinamis, daftar, dialog, input file dan notifikasi. |
| [public/preferences.js](../public/preferences.js) | Membaca preferensi awal, menerapkan tema dan menyediakan `tr()` serta `uiLocale()` untuk teks dinamis, angka dan tanggal. |
| [public/interface.js](../public/interface.js) | Mengatur teks dan atribut dwibahasa, pilihan bahasa dan tema serta konfirmasi sebelum pemuatan ulang saat memindai. |
| [public/appearance.css](../public/appearance.css) | Mengatur tampilan kontrol di bilah atas dan warna komponen pada tema gelap. |
| [public/style.css](../public/style.css) | Tata letak dua kolom desktop, penyesuaian pada 960 px, satu kolom hingga 760 px, dan animasi dengan dukungan pengurangan gerak. |
| [public/app.js](../public/app.js) | `route`, `home`, `live`, `read`, `scale`, `review`, `identify`, `add`, `show` dan pengendalian kamera. |
| [public/history.js](../public/history.js) | Validasi catatan lama, cadangan JSON, penggabungan, penyimpanan dan pemulihan. |
| [public/library.js](../public/library.js) | Antarmuka Riwayat dan Favorit, pencarian, impor dan ekspor. |
| [public/plantnet-core.js](../public/plantnet-core.js) | Memanggil Pl@ntNet, menyaring kandidat dan mencari ID GBIF. Dipakai server dan situs web. |
| [public/plant-names.js](../public/plant-names.js) | Daftar nama Indonesia per spesies dari iNaturalist. Dibuat oleh `node scripts/plant-names.js`, jangan diedit manual. |
| [public/names-core.js](../public/names-core.js) | Koreksi nama manual, pencarian nama dari nama ilmiah dan pemilihan nama dari GBIF. Dipakai server dan browser. |
| [public/care.js](../public/care.js) | Tabel perawatan singkat dengan halaman sumber per tanaman. `lookup` mencari spesies lebih dulu, lalu genus. `html` mengembalikan teks kosong jika tidak ada data. Hasil dengan keyakinan rendah tidak menampilkannya. |
| [public/crop.js](../public/crop.js) | `openCrop` memetakan koordinat pointer ke piksel gambar. Ada empat slider batas dan validasi luas pilihan positif. |
| [public/aruco.js](../public/aruco.js) | Deteksi ID 0 dari DICT_4X4_50 pada foto di worker dengan OpenCV.js. |
| [public/measure-core.js](../public/measure-core.js) | Kalibrasi, transformasi perspektif, luas masker pada bidang acuan dan jarak dua titik. |
| [public/measure.js](../public/measure.js) | Simulasi, interaksi titik, grafik pengukuran dan pembandingan dengan penggaris. |
| [output/pdf/Marker-TilikTunas.pdf](../output/pdf/Marker-TilikTunas.pdf) | PDF A4 dengan marker 5 × 5 cm dan garis pemeriksa skala 10 cm. |
| [public/segment.js](../public/segment.js) | Tampilan Canvas, pengaturan sensitivitas, siklus hidup worker dan unduhan PNG. |
| [public/segment-worker.js](../public/segment-worker.js) | Pemuatan OpenCV dan pengolahan gambar di Web Worker. |
| [public/segment-core.js](../public/segment-core.js) | Segmentasi HSV, morfologi, komponen terhubung dan statistik area. |
| [public/shape.js](../public/shape.js) | Menyusun titik 3D dari satu gambar: pot, daun dan tangkai untuk gambar tanpa latar, relief untuk foto biasa. |
| [public/cloud.js](../public/cloud.js) | `pixels` menghitung bagian hijau. `mountCloud` menangani Canvas, pemuatan Three.js, rotasi, perubahan ukuran dan pembersihan sumber daya. |
| [public/validation-core.js](../public/validation-core.js) dan [public/validation.js](../public/validation.js) | Seleksi data, ringkasan selisih, laporan per metode, formulir dan ekspor CSV. |
| [public/garden.js](../public/garden.js) dan [public/garden.css](../public/garden.css) | Profil, daftar tanaman, galeri, formulir perawatan, contoh kebun dan transfer data. |
| [public/forecast-core.js](../public/forecast-core.js), [public/forecast-view.js](../public/forecast-view.js) dan [public/forecast.css](../public/forecast.css) | Laju, galat dua pengamatan, grafik interaktif, target luas dan berat. |
| [public/scan-estimate.js](../public/scan-estimate.js) dan [public/scan-estimate.css](../public/scan-estimate.css) | Pemeriksaan foto dan estimasi dari tanaman lain di hasil pindai. |
| [test/forecast.test.js](../test/forecast.test.js), [test/scan-estimate.test.js](../test/scan-estimate.test.js) dan [scripts/forecast.js](../scripts/forecast.js) | Uji proyeksi, target, estimasi di hasil dan pergantian profil. |
| [public/model-core.js](../public/model-core.js) dan [public/model-data.js](../public/model-data.js) | Regresi, uji silang per tanaman, seleksi foto baru, inferensi dan ekspor parameter. |
| [public/model-view.js](../public/model-view.js) dan [public/model.css](../public/model.css) | Halaman pelatihan, grafik, rincian uji, masukan luas dan simulasi. |
| [test/model.test.js](../test/model.test.js), [test/model-data.test.js](../test/model-data.test.js) dan [scripts/model.js](../scripts/model.js) | Uji perhitungan, pemisahan tanaman, batas model, tampilan dan ekspor. |
| [public/weights.js](../public/weights.js) dan [public/weights.css](../public/weights.css) | Pencatatan berat, panen akhir, pemilihan pasangan foto dan tampilan laporan. |
| [public/dataset-core.js](../public/dataset-core.js) dan [public/dataset-view.js](../public/dataset-view.js) | Pemeriksaan foto, pembentukan fitur, filter, grafik berat, simulasi dan ekspor CSV. |
| [test/dataset.test.js](../test/dataset.test.js) dan [scripts/weights.js](../scripts/weights.js) | Uji pasangan penimbangan, CSV, penyaringan dan pemulihan data. |
| [public/garden-store.js](../public/garden-store.js) dan [public/garden-days.js](../public/garden-days.js) | Validasi cadangan, penyimpanan, tanggal kalender dan pengingat per tanaman. |
| [public/growth.js](../public/growth.js) dan [public/growth.css](../public/growth.css) | Pengelompokan pengamatan harian dan grafik SVG interaktif. |
| [public/sequence.js](../public/sequence.js) | Urutan pengamatan, kelompok sudut foto dan perubahan dua pengukuran. |
| [public/timeline.js](../public/timeline.js) dan [public/timeline.css](../public/timeline.css) | Timelapse, pemilihan tanggal, perbandingan dan kontrol aksesibel. |
| [public/timeline-video.js](../public/timeline-video.js) | Pembuatan WebM di browser dengan Canvas dan MediaRecorder. |
| [test/sequence.test.js](../test/sequence.test.js), [test/growth.test.js](../test/growth.test.js) dan [scripts/timeline.js](../scripts/timeline.js) | Uji angka, laju terbaru, pemutaran, perbandingan dan ekspor video. |
| [scripts/garden.js](../scripts/garden.js) | Tes integrasi Kebun, perawatan, pertumbuhan dan penautan foto. |
| [public/icons.js](../public/icons.js) | Ikon Lucide yang dipakai saat elemen dibuat. |
| `public/dm400.woff`, `public/dm700.woff` | Font lokal DM Sans reguler dan tebal. |
| `public/plant.webp`, `public/sample0.webp` sampai `sample2.webp` | Ilustrasi utama dan tiga contoh. |
| [test/aruco.test.js](../test/aruco.test.js), [test/measure.test.js](../test/measure.test.js) dan [scripts/measurement.js](../scripts/measurement.js) | Deteksi marker nyata pada gambar sintetis, geometri terukur dan pengujian antarmuka. |
| [test/segment.test.js](../test/segment.test.js) dan [scripts/segmentation.js](../scripts/segmentation.js) | Pengujian OpenCV dengan gambar sintetis dan pengujian segmentasi di browser. |
| [test/api.test.js](../test/api.test.js) | Tes otomatis dengan `node:test` dan respons eksternal simulasi. |
| [test/history.test.js](../test/history.test.js) dan [test/cloud.test.js](../test/cloud.test.js) | Validasi riwayat, piksel dan pergantian renderer. |
| [scripts/ui.js](../scripts/ui.js) dan [scripts/media.js](../scripts/media.js) | Uji browser otomatis memakai profil sementara, gambar contoh dan video simulasi. |
| [test/validation.test.js](../test/validation.test.js) dan [scripts/validation.js](../scripts/validation.js) | Statistik, penyaringan, formulir pembanding, data simulasi dan isi unduhan. |
| [test/antarmuka.md](../test/antarmuka.md) | Langkah uji manual antarmuka. |

`preferences.js` berjalan sebelum CSS agar warna dan atribut `lang` sesuai sejak tampilan pertama. Setelah elemen halaman tersedia, `interface.js` menerapkan teks `data-en` dan atribut seperti `data-en-aria-label` sebelum ikon dan data pengguna dimasukkan. Muat modul fitur sesuai urutan dependensinya di `index.html`, lalu `app.js`. `window.inlineAssets` menandai HTML mandiri dan `window.tilikWeb` menandai situs statis.

### Perpindahan halaman dan sumber daya

`stop()` menaikkan penghitung `generation` untuk mengabaikan hasil operasi lama, melepas tampilan titik, menghentikan track kamera atau layar dan membersihkan `video.srcObject`. Pengguna dapat berpindah halaman saat izin atau respons masih ditunggu. Tombol **Batalkan identifikasi** mempertahankan foto dalam tampilan tinjau. Pembatalan dan navigasi menghentikan permintaan browser. Server meneruskan pembatalan ke layanan luar saat mendeteksi putusnya koneksi. Foto yang sudah terkirim mungkin telah diterima penyedia.

### Arah desain

Tema terang memakai panel putih dan teks hijau tua. Tema gelap memakai latar `#0d1915`, panel `#152720` dan teks `#eff8f0`. Atribut `data-appearance` pada elemen `<html>` menyatakan pilihan pengguna dan `data-theme` menyatakan tema yang sedang tampil. Mode Sistem mengikuti `prefers-color-scheme`. Pertahankan warna asli foto dan masker serta keterbacaan grafik, label sumber dan fokus keyboard pada layar kecil.

## 5. Pengolahan foto dan visualisasi 3D

### Dimensi dan kompresi

| Tahap | Implementasi |
|---|---|
| File masuk | JPG, PNG, atau WebP. Batas browser 10.485.760 byte atau 10 MiB. |
| Normalisasi | Sisi terpanjang maksimal 1.920 piksel, rasio aspek tetap, tanpa memperbesar foto kecil. Canvas menghasilkan JPEG kualitas 0,90. |
| Crop | Kotak bisa ditarik dengan mouse atau sentuhan, atau diatur melalui slider. Hasil JPEG kualitas 0,94. Foto awal adalah gambar yang sudah dinormalisasi. |
| Identifikasi | Browser mengirim JPEG yang sedang ditinjau. Batas server 6.000.000 byte. |
| Riwayat | Sisi terpanjang maksimal 560 piksel, JPEG kualitas 0,80 sebagai data URL. Contoh memakai indeks aset. |

### Persentase hijau

`pixels(image, 170)` membuat sampel dengan sisi terpanjang 170 piksel. Sampel dengan alpha di bawah 128 dilewati. Nilai kanal RGB berada pada rentang 0–255.

```text
hijau = G > 1,06 × R dan G > 1,08 × B dan G > 42
persentase = 100 × jumlah_piksel_hijau / max(jumlah_piksel_valid, 1)
```

Hasil disimpan sebagai string dengan satu angka desimal. Misalnya, 420 sampel hijau dari 1.000 sampel valid menghasilkan 42,0%. Seluruh area yang terlihat memengaruhi hasil, termasuk rumput, dinding, pot, dan bayangan. Crop dapat mengubah nilainya. Jangan menafsirkan angka ini sebagai persentase kesehatan, luas daun dalam cm², atau akurasi AI.

**Sorot hijau** menumpangkan warna terang pada sampel yang lolos ambang dan menggelapkan sampel lain. Foto dan JPEG yang dikirim tidak berubah. Saat hasil pribadi dibuka kembali, sorotan dihitung ulang pada pratinjau 560 px sehingga angkanya dapat sedikit berbeda dari nilai saat pemindaian yang tetap ditampilkan di panel.

### Segmentasi tanaman

**Coba langsung** dengan tombol **Segmentasi** di foto Monstera dalam pot. Demo ini tidak menambah riwayat. Untuk foto sendiri, unggah atau ambil gambar, potong bila perlu, lalu pilih **Segmentasi**.

- **Kontur** menandai tepi seleksi dan kotak yang melingkupi semua area terpilih. Kotak mencakup celah di antara daun.
- **Tanpa latar** menunjukkan hasil dengan bagian di luar seleksi dibuat transparan. Pola kotak-kotak hanya untuk pratinjau.
- **Masker** menampilkan piksel terpilih dalam warna putih dan sisanya hitam. **Bandingkan** menempatkan foto di kiri dan hasil di kanan. Geser garis pemisah atau gunakan tombol panah.
- Naikkan **Sensitivitas warna** untuk menyertakan lebih banyak hijau pucat atau gelap. Tombol putar balik mengembalikan nilai awal 50. Jika seleksi kosong, ubah sensitivitas atau ganti foto.
- **PNG transparan** dan **PNG masker** memakai resolusi analisis. Garis kontur, kotak dan teks tidak disertakan.
- **Gunakan hasil** melampirkan ringkasan pada foto yang sedang ditinjau. Tekan **Simpan analisis** atau lakukan identifikasi untuk menyimpannya. Mengubah potongan foto menghapus seleksi sementara. Jika hasil sudah ada, **Simpan ke riwayat** memperbarui catatan itu.
- Saat membuka ulang foto pribadi, hanya pratinjau kecil yang tersedia. **Segmentasi pratinjau** bisa menghasilkan angka berbeda. Jika sudah ada ringkasan, perhitungan ulang atas pratinjau tidak menimpa hasil asli. Buka **Area terpilih** pada hasil untuk melihat rincian yang tersimpan.

**Cara membaca hasil** — Luas dalam px² adalah jumlah piksel yang lolos seleksi. Persentase foto membagi luas tersebut dengan jumlah piksel pada resolusi analisis. Tiga persentase warna dihitung di dalam area terpilih saja. Angka ini tidak menentukan kesehatan, ukuran fisik atau berat. Latar dan pot hijau bisa terpilih. Buah merah dan daun yang tidak hijau dapat terlewat. Jika kotak mencapai tepi gambar, periksa kembali apakah bagian tanaman terpotong.

**Pemrosesan lokal** — Canvas mempertahankan rasio gambar dengan sisi terpanjang sampai 1.280 px tanpa memperbesar foto kecil. Worker menerima data RGBA satu kali, mengolahnya dengan OpenCV.js dan mengirim balik masker, kontur serta ringkasan. Aplikasi menghentikan worker ketika pengguna kembali atau berpindah halaman. Server hanya menyajikan pustaka dari `/opencv.js`. Demo HTML memakai pustaka yang tertanam. Foto asli tetap digunakan jika pengguna kemudian memilih identifikasi.

1. Konversi RGBA → RGB → HSV 8-bit. Pada sensitivitas 50, H berkisar 34–80, S minimal 48 dan V minimal 42. Piksel dengan alpha di bawah 128 diabaikan.
2. Operasi morfologi *opening* memakai kernel elips 3 × 3. Komponen terhubung dengan delapan arah yang lebih kecil dari nilai terbesar antara 9 piksel dan 0,01% gambar dibuang.
3. Piksel yang tersisa dibagi menurut H. Di bawah 45 masuk kelompok hijau kekuningan, 45–74 hijau, 75 ke atas hijau kebiruan. Rongga tetap dikecualikan saat menghitung luas.
4. Kotak dihitung dari masker akhir. Pengurangan hasil erosi dari masker menghasilkan kontur dalam. **Sorot hijau** tetap memakai sampel RGB pada bagian sebelumnya sehingga persentasenya dapat berbeda.

### Pengukuran dalam sentimeter

**Persiapan foto**

1. Unduh [marker TilikTunas](../output/pdf/Marker-TilikTunas.pdf) dari **Panduan** atau **Marker PDF** di layar pengukuran. Cetak di A4 pada skala 100%. Matikan penyesuaian ke halaman. Pastikan garis pembanding sepanjang 10 cm. Ukur ulang sisi luar kotak hitam tanpa bingkai putih. Sisakan margin putih saat memotong.
2. Letakkan satu marker di samping tanaman, rata dan sedekat mungkin dengan bidang tajuk. Pastikan marker, keempat sudut hitam dan seluruh tanaman terlihat jelas. Gunakan latar polos yang tidak hijau. Foto tegak lurus dari atas. Hindari lensa sangat lebar.
3. Unggah foto atau gunakan kamera. Potong foto sebelum mengukur dan pertahankan acuan di dalam gambar. Tekan **Ukur tanaman**. Periksa batas area hijau, sesuaikan sensitivitas bila perlu, lalu pastikan ukuran acuan sesuai.

**Pilihan kalibrasi**

- **ArUco** memakai satu marker `DICT_4X4_50` ID 0. Isikan panjang cetak terukur dalam cm, dengan nilai awal 5 cm. Kotak biru menandai empat sudut. Marker ganda, sisi kurang dari 32 piksel pada gambar analisis atau proyeksi yang tidak stabil tidak dipakai. Bila marker tidak ditemukan, metode manual tersedia.
- **Dua titik** memakai jarak yang diketahui pada penggaris atau benda datar di foto. Tekan dua ujungnya atau tarik garis, geser setiap titik untuk mengoreksi posisi, lalu masukkan jarak dalam cm. Usahakan acuan sepanjang mungkin, minimal 20 piksel. Skala manual seragam sehingga kamera perlu sejajar dengan bidang ukur. Nilai acuan yang diterima adalah 0,1 sampai 1.000 cm. Koma dan titik desimal didukung.
- **Penggaris** tersedia setelah kalibrasi. Pilih dua titik lain untuk mengukur jarak. Pada foto samping, tentukan pangkal tepat di atas media tanam dan ujung pucuk untuk memperkirakan tinggi. Acuan harus terletak di bidang vertikal yang sama. Nilai penggaris adalah jarak lurus antara titik pilihan. TilikTunas tidak menentukan pangkal dan pucuk secara otomatis.
- Gunakan tombol reset di sebelah **Penggaris** untuk menghapus kedua titik alat aktif. Pada kanvas dengan fokus keyboard, gunakan panah untuk bergerak, Shift bersama panah untuk 10 piksel, dan Enter untuk menempatkan titik.

**Membaca dan memeriksa hasil**

Lebar mengikuti sumbu X dan panjang mengikuti sumbu Y pada bidang marker, atau sumbu foto jika memakai metode manual. Kotak putus-putus mencakup seluruh area hijau yang terpilih. Saat memakai ArUco, TilikTunas membentuk homografi dari empat sudut marker dan memproyeksikan tiap rentang piksel hijau ke bidang tersebut. Luas adalah jumlah luas segiempat hasil proyeksi. Celah dan lubang tidak masuk hitungan. Pada mode dua titik, luas sama dengan jumlah piksel terpilih dikalikan kuadrat skala.

Luas dalam cm² merupakan estimasi proyeksi pada bidang acuan. Daun bertumpuk dihitung sekali. Jarak acuan yang berbeda dari tajuk, distorsi lensa, daun di luar bidang, latar hijau dan tajuk terpotong dapat mengubah hasil. Kalibrasi ini belum mencakup koreksi distorsi intrinsik lensa.

Buka **Bandingkan dengan penggaris asli**. Pilih lebar, panjang atau penggaris interaktif, lalu masukkan ukuran fisik independen pada arah yang sama. Selisih absolut adalah nilai mutlak perbedaan estimasi dan pengukuran aktual. Persentasenya dihitung terhadap nilai aktual. Hasil satu pengamatan tidak menunjukkan akurasi umum aplikasi.

Gunakan **Gunakan hasil** lalu **Simpan analisis** untuk foto baru. Untuk hasil yang sudah ada, gunakan **Simpan ke riwayat**. Buka rincian **Estimasi luas** untuk melihat kalibrasi, ukuran, jarak dan selisih. Mengubah potongan foto membatalkan pengukuran sementara. Pada pratinjau foto pribadi, panjang acuan yang tersimpan bisa digunakan lagi, tetapi marker perlu dideteksi ulang atau titik ditandai kembali karena resolusinya berbeda. Pratinjau tidak menimpa hasil asli yang sudah tersimpan.

### Validasi pengukuran

1. Pasang penggaris atau marker pada bidang yang sama dengan bagian tanaman yang diukur. Foto tegak lurus. Pertahankan arah sumbu pengukuran di setiap pengulangan. Periksa batas area hijau sebelum menyimpan pengukuran.
2. Ukur tanaman secara terpisah dengan penggaris pada arah yang sama. Misalnya, bila TilikTunas mengestimasi lebar tajuk 19,8 cm dan penggaris menunjukkan 20 cm, masukkan **20** sebagai lebar aktual. Panjang sisi marker hanya untuk kalibrasi.
3. Pada hasil tersimpan pilih **Validasi ukuran**. Cara lain adalah membuka **Validasi** dan memilih foto. Setiap foto memuat satu pembanding aktif untuk lebar, panjang atau jarak antartitik penggaris. Jarak memerlukan dua titik yang sudah diukur pada foto. Mengganti ukuran akan mengganti pembanding lama saat menyimpan. Kosongkan nilai aktual untuk menghapus pembanding saja.
4. Beri ID yang sama untuk individu yang sama, misalnya `Selada-01`. Catat sudut, sumber cahaya dan jarak kamera dalam cm. Keempatnya opsional. ID tanaman adalah label untuk mengelompokkan foto. Waktu yang dicatat adalah waktu pemindaian di TilikTunas, yang dapat berbeda dari waktu pengambilan foto.
5. Ambil beberapa foto berulang. Pertahankan objek dan arah pengukuran, lalu ubah satu kondisi dalam satu waktu, misalnya jarak kamera. Masukkan ukuran asli pada setiap foto. Gunakan filter tanaman, metode, ukuran dan sudut untuk membandingkan kelompok yang sepadan. Foto dengan area hijau menyentuh tepi diberi peringatan dan tetap dihitung jika ada pembanding.

**Cara membaca laporan**

Selisih bertanda dihitung dari estimasi TilikTunas dikurangi ukuran aktual. Selisih pada contoh di atas adalah −0,2 cm, atau 1% secara absolut. Garis tengah menandai nol. Panjang batang mengikuti selisih absolut terbesar yang sedang ditampilkan.

| Ukuran | Cara menghitung |
|---|---|
| MAE (cm) | Rata-rata nilai absolut selisih. |
| MAPE (%) | Rata-rata persentase selisih absolut terhadap angka aktual pada setiap foto. |
| Bias (cm) | Rata-rata selisih bertanda. Nilai positif berarti TilikTunas rata-rata mengestimasi lebih besar. |
| RMSE (cm) | Akar kuadrat rata-rata kuadrat selisih. Tersedia di **Bandingkan metode kalibrasi**. |

Statistik memakai satu pasangan per foto yang memiliki pembanding dan sesuai filter, termasuk data versi 0.4.0. Tanpa pasangan, nilai ditampilkan sebagai tanda pisah. Hasil dari menu **Contoh** dan simulasi bawaan dikecualikan. Jangan mengunggah gambar demo sebagai foto pribadi untuk uji lapangan. Ringkasan hanya menggambarkan foto yang dipilih. Akurasi fisik dan ambang kelayakan masih memerlukan pengujian.

**Unduh CSV** mengekspor satu baris per foto sesuai filter. Foto tanpa ukuran aktual memiliki kolom pembanding kosong. Formatnya UTF-8 dengan BOM, pemisah koma, angka desimal bertitik dan waktu UTC. Kolom berisi ID pemindaian, ID tanaman, kondisi foto, kalibrasi, status tepi, dimensi dan selisih. Berkas ini tidak memuat gambar. Pilih tipe teks untuk kolom ID di aplikasi spreadsheet agar nol di awal tetap utuh. Gunakan ekspor JSON dari Riwayat untuk pemulihan. Contoh laporan tidak mengaktifkan unduhan atau penyimpanan.

### Visual 3D

- Gambar tanpa latar, seperti Monstera di halaman awal, disusun menjadi bentuk utuh. Bagian tanpa warna hijau yang padat di bawah dianggap pot dan dibuat bulat. Bagian tebal di atasnya dianggap daun, masing-masing dengan jarak, kemiringan dan lengkungan sendiri. Tangkai menghubungkan daun ke tengah pot. Salinan daun yang diputar mengelilingi pot mengisi sisi yang tidak ada di foto.
- Foto biasa tidak memuat sisi belakang. Foto itu menjadi relief halus dari kecerahan dan area hijau, dengan putaran dibatasi sekitar 40 derajat ke tiap sisi.
- Atribut `data-renderer` pada `#cloud` berisi `webgl` atau `canvas` sesuai renderer yang sudah menggambar. Jika konteks WebGL hilang, Canvas mengambil alih. HTML mandiri memprioritaskan modul tertanam. Saat server menemukan `node_modules/three/build/three.module.js`, klien mengimpor `./three.js`. Jika berkas lokal tidak terdeteksi, klien mencoba jsDelivr untuk versi 0.170.0. Jika impor gagal, tampilan Canvas tetap dapat digunakan.
- Implementasi Three.js memakai `Scene`, `OrthographicCamera`, `WebGLRenderer`, `BufferGeometry`, `PointsMaterial` dan `Points`. Canvas memproyeksikan titik yang sama dan menyimpan titik terdekat untuk tiap piksel, sehingga daun depan menutupi daun belakang.
- Seret horizontal untuk memutar dan vertikal untuk memiringkan. Animasi otomatis menghormati `prefers-reduced-motion`. Saat keluar, fungsi pelepas menghentikan animasi, observer dan sumber daya WebGL.
- Foto yang dibuka dari riwayat memakai pratinjau. Visualnya bisa berbeda dari foto resolusi penuh. **Sumbu Z tidak merekam jarak kamera.** Pengukuran nyata membutuhkan kalibrasi tersendiri.

## 6. Kontrak API

Basis lokal bawaan adalah [http://127.0.0.1:3000](http://127.0.0.1:3000). Semua contoh respons di bawah bersifat ilustratif. Tidak ada API untuk akun, daftar tanaman, riwayat server, atau pengukuran.

### GET /api/status

```json
{
  "ready": false,
  "local": true
}
```

| Atribut | Arti |
|---|---|
| `ready` | Server mendeteksi nilai `PLANTNET_API_KEY` setelah spasi awal dan akhir dibuang. |
| `local` | Berkas modul Three.js ada saat server mulai. Keberhasilan WebGL perlu diperiksa di browser. |

### POST /api/identify

| Bagian | Nilai yang diharapkan |
|---|---|
| `Content-Type` | `image/jpeg` |
| `X-Flora` | `scan` |
| `Accept-Language` | Aplikasi mengirim `id-ID` atau `en-US` sesuai bahasa antarmuka. |
| Body | Byte JPEG secara langsung, maksimum 6.000.000 byte |
| Sukses | Array hingga tiga kandidat, mengikuti urutan Pl@ntNet |
| Gagal | Status HTTP 4xx atau 5xx dengan objek JSON `{"error":"Pesan untuk pengguna","code":"KODE"}` |

Contoh satu objek di dalam array respons, dengan skor fiktif dan tanpa ID GBIF.

```json
[
  {
    "score": 0.87,
    "latin": "Lactuca sativa",
    "name": "Selada",
    "family": "Asteraceae",
    "id": ""
  }
]
```

1. Server memeriksa header, ketersediaan kunci, ukuran, serta struktur JPEG termasuk penanda awal dan akhir, panjang segmen, dimensi positif dan data pemindaian. Server tidak mendekode seluruh piksel.
2. Server membungkus gambar sebagai multipart dengan `images=photo.jpg` dan `organs=auto` serta `lang` sesuai bahasa antarmuka untuk [Pl@ntNet single-species identification](https://my.plantnet.org/doc/api/identify). Endpoint upstream adalah `POST /v2/identify/all` pada `my-api.plantnet.org`, dengan batas waktu 25 detik. Versi aplikasi ini mengirim satu foto. API penyedia mendukung hingga lima foto dari individu yang sama.
3. Dalam Bahasa Indonesia, urutan nama adalah koreksi di `names-core.js`, daftar `plant-names.js`, nama GBIF berkode `ind` yang paling sering muncul, nama umum pertama dari Pl@ntNet, lalu nama ilmiah. GBIF hanya dihubungi untuk kandidat yang punya ID dan tidak ada di daftar, dengan batas 3,5 detik. Nama dari daftar dipasang saat ditampilkan dan tidak mengubah catatan tersimpan. Respons API tetap memuat nama dari Pl@ntNet atau GBIF. Dalam bahasa Inggris, nama umum pertama dari Pl@ntNet dipakai bila ada. Nama umum bisa tetap berbahasa lain jika Pl@ntNet tidak memilikinya dalam bahasa antarmuka. Skor dari 0 hingga 1 ditampilkan dalam persen dengan satu angka desimal. Jika skor tertinggi di bawah 5%, hasil dianggap `NO_MATCH` karena Pl@ntNet juga memberi nama pada foto tanpa tanaman.
4. Jika kandidat tertinggi belum memiliki ID GBIF, server mengirim nama ilmiah ke [GBIF Species API](https://techdocs.gbif.org/en/openapi/v1/species) melalui `GET /v1/species/match?name=...`, dengan batas waktu 3,5 detik. Hanya kecocokan `EXACT` yang diambil dari pencarian ini. Kegagalan GBIF tidak membatalkan hasil utama. ID untuk tautan harus berupa angka.
5. Data identifikasi disimpan di browser setelah respons sukses dan masih relevan dengan sesi tinjau.

### Perilaku kesalahan saat ini

Jika bahasa pertama di `Accept-Language` adalah `en` atau variannya seperti `en-US`, server mengirim pesan `error` dalam bahasa Inggris dengan `Content-Language: en`. Selain itu, server memakai bahasa Indonesia dengan `Content-Language: id`. Status HTTP dan nilai `code` tetap sama untuk kedua bahasa. Gunakan `code` untuk membedakan jenis kesalahan.

| HTTP | Kode | Arti |
|---|---|---|
| 400 | `INVALID_HEADERS`, `INVALID_JPEG` | Header atau struktur gambar tidak sesuai |
| 405 | `METHOD_NOT_ALLOWED` | Gunakan POST |
| 413 | `IMAGE_TOO_LARGE` | Ukuran melebihi 6.000.000 byte |
| 422 | `NO_MATCH`, `IMAGE_REJECTED` | Tidak ada kandidat, skor tertinggi di bawah 5%, atau penyedia menolak foto |
| 429 | `QUOTA_EXCEEDED` | Kuota habis |
| 500 | `INTERNAL_ERROR` | Gangguan pemrosesan internal |
| 502 | `BAD_RESPONSE`, `PROVIDER_ERROR` | Respons tidak valid atau penyedia tidak dapat dihubungi |
| 503 | `KEY_MISSING`, `KEY_REJECTED` | Kunci belum terpasang atau ditolak |
| 504 | `TIMEOUT` | Batas waktu identifikasi terlewati |

Klien lama yang mengharapkan HTTP 200 saat layanan gagal perlu menangani status baru. Jika identifikasi gagal, pengguna masih bisa memotong foto dan menyimpan analisis warna. Label **Kunci Pl@ntNet terpasang** hanya melaporkan konfigurasi. **Pl@ntNet terhubung** muncul setelah permintaan berhasil pada sesi halaman itu. Hindari mencatat URL lengkap yang memuat kunci.

## 7. Data dan privasi

### Penyimpanan preferensi

Kedua preferensi memakai kunci `localStorage` sendiri. Mengubahnya tidak mengonversi data Riwayat (`flora-v1`) atau Kebun (`flora-garden-v1`). Cadangan JSON Riwayat dan Kebun tidak menyertakan preferensi tampilan.

| Kunci | Nilai | Perilaku |
|---|---|---|
| `tiliktunas-language` | `id` (bawaan), `en` | Menentukan bahasa dan format lokal `id-ID` atau `en-US` saat halaman dimuat. |
| `tiliktunas-theme` | `system` (bawaan), `light`, `dark` | Perubahan tema berlaku langsung dan tersinkron di tab lain yang berbagi penyimpanan. |

Parameter `?lang=id` atau `?lang=en` di alamat halaman mendahului preferensi yang tersimpan. Letakkan parameter sebelum bagian rute, misalnya `?lang=en#forecast/demo`. Bila browser menolak penyimpanan, pemilih bahasa memakai parameter tersebut agar pilihan bertahan saat halaman dimuat ulang. Tema tetap dapat diubah untuk halaman yang sedang dibuka.

### Bentuk catatan saat ini

`localStorage` memakai kunci `flora-v1` berisi array. Berikut contoh catatan bawaan. Angka waktu dan warna hanya ilustrasi.

```json
[
  {
    "id": 1760000000000,
    "results": [
      {"name": "Selada", "latin": "Lactuca sativa", "family": "Asteraceae"}
    ],
    "green": "42.0",
    "type": "Contoh",
    "index": 1,
    "pic": "",
    "saved": false
  }
]
```

- `id` adalah waktu pembuatan hasil dalam milidetik dari `Date.now()`. Satu ID mewakili satu pemindaian. ID permanen untuk tanaman individual masih perlu dirancang.
- `type` bernilai `Contoh`, `Lokal` atau `Pl@ntNet`. Untuk `Lokal`, hasil menampilkan “Analisis warna” dan “Foto pribadi”. Bidang `family`, `score`, dan `id` kandidat tidak selalu ada.
- `index` menunjuk aset contoh 0 hingga 2. Untuk foto pribadi, `index` biasanya tidak diserialisasi dan `pic` berisi data URL JPEG kecil.
- `saved` menandai favorit. Menghapus hasil menghilangkan seluruh entri pada browser tersebut. Saat penyimpanan penuh atau diblokir, aplikasi memberi peringatan. Hasil yang masih tampil bisa belum tersimpan.

Jika pengguna memilih menyimpan segmentasi, catatan dapat berisi `segment` dengan resolusi analisis (`width`, `height`), `sensitivity`, `area`, kotak `box`, jumlah piksel per kelompok dalam `colors`, serta `touchesEdge`. Masker dan potongan transparan tidak dimasukkan ke penyimpanan atau JSON. Unduh kedua PNG secara terpisah bila diperlukan. Catatan dan cadangan versi 1 terdahulu tetap dapat dibaca.

Hasil terkalibrasi menyimpan `segment.measurement` opsional. Isinya metode, panjang acuan, titik kalibrasi pada gambar analisis, lebar, panjang dan luas proyeksi. Data penggaris dan nilai pembanding ikut disimpan jika tersedia. Cadangan versi 1 dan catatan tanpa pengukuran tetap didukung. File PDF disajikan melalui `/Marker-TilikTunas.pdf` dan disertakan dalam build HTML.

`measurement.validation` memuat `axis` dan `actualCm`. Informasi lapangan disimpan dalam `measurement.field` dengan atribut opsional `plantId`, `view` (`top` atau `side`), `light` (`natural`, `artificial` atau `mixed`) dan `distanceCm`. ID berisi hingga 40 karakter dan diawali huruf atau angka. Isian lainnya dapat berupa huruf, angka, spasi, titik, garis bawah dan tanda hubung. Gunakan kode tanaman tanpa nama orang. Jarak kamera diterima dari 0,1 sampai 10.000 cm. Mengubah pembanding atau atribut lapangan tidak menghitung ulang segmentasi atau ukuran foto asli.

### Cadangan Kebun

Kebun memakai kunci `flora-garden-v1` tersendiri di `localStorage`. Cadangan JSON versi 1 berisi `plants` untuk profil, `care` untuk catatan perawatan dan `links` untuk tanggal, sudut dan hubungan dengan ID pemindaian. Jika ada penimbangan, `weights` menyimpan berat, tanggal, jam, bagian, tanda panen akhir, catatan dan ID foto yang dipilih. Cadangan lama tanpa `weights` tetap dapat diimpor. Profil bisa memuat `target` opsional dengan `unit` berupa `area`, `shoot` atau `whole` dan `value` positif. Saat ID tanaman cocok, impor mempertahankan target profil lokal. ID tanaman di Validasi merupakan label lapangan dan tidak otomatis menyatukan beberapa pot. Penautan ke profil kebun perlu dipilih secara eksplisit.

Untuk pindah perangkat atau profil browser, simpan **dua berkas**.

- **Riwayat → Ekspor** menyertakan hasil pengukuran dan pratinjau foto.
- **Kebun → Ekspor kebun** menyertakan profil, lokasi, catatan perawatan, penimbangan dan tautan foto. Simpan kedua berkas secara pribadi.

Impor cadangan Riwayat dan Kebun melalui menu masing-masing. Urutannya bebas. Tautan yang fotonya belum ditemukan akan ditandai sampai hasil dengan ID pemindaian yang sama tersedia. Gunakan kedua cadangan dari kebun yang sama dan periksa pratinjau sebelum ekspor. Pemulihan mencocokkan ID pemindaian, sehingga ID yang sama dari dua koleksi berbeda bisa menunjuk foto yang keliru. Impor Kebun hingga 4 MiB menambahkan data baru, mempertahankan data lokal pada ID yang sama dan mencegah foto ditautkan dua kali. Jika tanggal tanam bertentangan dengan tanggal catatan, tautan tidak cocok atau dua ID penimbangan berbeda memakai tanaman dan hari yang sama, seluruh impor ditolak tanpa menimpa kebun. Batas ruang total tetap mengikuti browser. Mode server dan HTML luring dapat menggunakan penyimpanan berbeda.

### Cadangan dan pemulihan

1. Gunakan **Riwayat → Ekspor** untuk mengunduh seluruh hasil yang terbaca, termasuk favorit dan pratinjau, meskipun filter aktif. File JSON berisi `{"version":1,"records":[...]}`. Perlakukan file ini sebagai data pribadi.
2. Gunakan **Impor** untuk memilih satu file maksimal 12 MiB. TilikTunas menerima format versi 1 dan array mentah dari penyimpanan lama. Tinjau jumlah catatan sebelum mengonfirmasi. Jika ID sama, hasil yang sudah ada dipertahankan, termasuk penanda favorit.
3. Entri dengan gambar eksternal, bidang tidak valid atau versi yang tidak didukung membatalkan seluruh impor. Pratinjau pribadi harus berupa JPEG tertanam dengan dimensi hingga 560 × 560 piksel. Batas penyimpanan browser tetap berlaku.
4. Bila data lokal rusak, buka **Riwayat → Tinjau pemulihan → Unduh data asli**. Pemulihan hanya menulis ulang hasil yang terbaca setelah konfirmasi. Jika tidak ada hasil yang terbaca, pemulihan akan membuat daftar kosong. Simpan salinan asli sebelum melanjutkan.
5. Jika penyimpanan gagal, gunakan **Unduh JSON** pada hasil yang sedang ditampilkan agar dapat diimpor kembali. Penyimpanan baru membaca ulang data terbaru, termasuk entri dari tab lain. Perubahan pada hasil lama ditolak jika isi penyimpanan sudah berubah.

### Batas penyimpanan dan pengiriman data

- Riwayat melekat pada browser, profil dan origin. `localhost`, `127.0.0.1`, porta berbeda, dan file HTML dapat memiliki penyimpanan terpisah. Menyalin kode ke Codex tidak memindahkan riwayat. Gunakan file cadangan untuk memindahkan salinan. Menghapus hasil di aplikasi tidak menghapus file cadangan.
- Analisis warna, pemotongan, dan perhitungan titik dilakukan di browser. Pemuatan pustaka dari CDN dapat menghubungi jsDelivr. Foto pribadi dikirim untuk pengenalan spesies hanya saat pengguna memilih **Kenali tanaman**.
- Server TilikTunas versi ini memproses foto di memori. Penyedia luar mempunyai ketentuan sendiri. Menghapus hasil dari browser hanya menghapus salinan lokal. Potong tangkapan layar yang memuat informasi pribadi sebelum identifikasi.
- Pertahankan kunci di `.env` atau variabel lingkungan server. Jangan menempelkannya ke prompt Codex, frontend, berkas contoh, URL yang dibagikan, log, atau arsip.
- Prototipe belum memiliki autentikasi pengguna, kontrol kuota per pengguna, atau perlindungan lengkap untuk server publik. Sebelum deployment bersama, rancang HTTPS, pembatasan akses dan permintaan, pemeriksaan isi gambar, serta kebijakan retensi data.

## 8. Pengujian dan pemecahan masalah

### Hasil verifikasi 1.6.0 di Windows

- Pada 29 Desember 2026, situs web versi 1.2.0 diperiksa dengan kunci dan layanan Pl@ntNet asli memakai gambar contoh. Selada mendapat 94,0%, Monstera 44,1% dan Tomat 27,1%, semuanya kandidat teratas yang benar. Pola hijau tanpa tanaman mendapat 0,6%, yang menjadi alasan batas 5% di 1.2.1. Gambar contoh adalah ilustrasi, jadi angka ini bukan ukuran akurasi di lapangan.
- `npm test` menjalankan 128 tes Node.js, terdiri dari 11 tes API, 5 tes Pl@ntNet dan build web, 6 tes nama tanaman, 3 tes panduan perawatan, 18 tes riwayat, 5 tes visualisasi, 3 tes bentuk 3D, 6 tes segmentasi, 5 tes ArUco, 6 tes geometri, 6 tes validasi ukuran, 13 tes penyimpanan kebun, 3 tes jadwal, 9 tes pertumbuhan, 4 tes urutan dan perbandingan foto, 5 tes dataset berat, 10 tes regresi berat, 4 tes estimasi di hasil pindai dan 6 tes proyeksi. Semuanya lulus dengan Node.js 24.22.1.
- Uji API tanpa kunci memeriksa respons `503 KEY_MISSING` dalam bahasa Indonesia dan Inggris. Pesan dan `Content-Language` mengikuti bahasa permintaan, kode kesalahan tetap sama dan penyedia tidak dihubungi.
- [Uji manual bahasa dan tema](../test/antarmuka.md#bahasa-dan-tema) mencakup pergantian bahasa, pemindaian yang belum disimpan, perubahan tema perangkat, penyimpanan preferensi dan tampilan di layar kecil.
- `npm run test:ui` menjalankan [skrip Playwright](../scripts/ui.js) dengan profil terpisah. Pengujian di Chrome dan Edge mencakup server lokal 1.366 px, demo HTML luring 390 px dan pemeriksaan lebar halaman 320 px. Uji kamera memakai lebar 375 px. Ukuran tersebut merupakan emulasi tata letak.
- Uji model menggunakan contoh dengan hubungan luas dan berat yang diketahui. Tes memeriksa pengelompokan seluruh tanggal milik satu tanaman, pembanding, model lemah, pemilihan foto baru, batas luas, navigasi keyboard dan ekspor JSON. Tes ini tidak mengukur akurasi di lapangan.
- Uji berat dengan data sintetis mencakup dua tanaman bernama sama, penggantian tanggal dan pasangan foto, filter, panen akhir, penyuntingan, ekspor CSV, pemulihan cadangan, pelepasan foto dan pemisahan data simulasi.
- Tes timelapse mencakup foto dengan tanggal sama, pemindaian yang terlambat ditambahkan, foto hilang, pemisahan sudut, putar dan jeda, navigasi keyboard serta pembatalan dan pengunduhan WebM pada browser yang mendukung. Dimensi video diverifikasi setelah dekode.
- Uji alur sehari-hari berjalan di layar HP 360 × 640, 390 × 664 dan 412 × 760. Tes memeriksa bahwa tombol utama terlihat tanpa digulir, lalu mengenali tanaman, menambahkannya ke Kebun dan mencatat penyiraman.
- Uji Kebun mencakup dua tanaman sejenis, pengingat, catatan perawatan, pemindaian dari profil, tautan foto, grafik lintas tanggal, perubahan dari tab lain, ekspor dan impor data.
- Pengujian laporan mencakup pembanding kosong, selisih nol, pengubahan data lapangan, penyaringan, CSV tanpa gambar dan pencocokan statistik dengan hasil perhitungan pada data sintetis.
- Pengukuran diuji pada gambar sintetis dengan panjang dan luas diketahui, termasuk rotasi, transformasi perspektif, lubang, gambar tanpa marker dan skala tidak valid. Di browser, persegi panjang 300 × 200 piksel dengan marker 120 piksel bersisi 5 cm ditargetkan berukuran 12,5 × 8,33 cm. Toleransi 4% pada uji interaksi mencakup kompresi dan posisi kursor. Ini bukan batas galat lapangan.
- Uji segmentasi mencakup dua daun sintetis dengan lubang, bintik pengganggu, latar tanpa hijau, sensitivitas, kategori warna, kontur dan pelepasan memori. Uji browser membandingkan jumlah piksel dalam kedua file PNG dengan luas di panel, menguji penutupan worker dan memeriksa ringkasan di riwayat. Akurasi lapangan belum diukur.
- WebGL 2 berhasil menggambar pada server dan demo luring. Setelah konteks WebGL sengaja dilepas, Canvas 2D menggantikan tampilan. Pengujian ini tidak menentukan apakah akselerasi GPU fisik aktif.
- Alur contoh, favorit, hapus, file rusak atau terlalu besar, crop, pembatalan crop, sorotan hijau, pencarian, ekspor, impor dan pemulihan diuji. Tes tambahan mencakup tab kedua dan simulasi penyimpanan penuh.
- Pengujian memakai video dari Canvas, respons Pl@ntNet dan GBIF simulasi, serta foto bawaan. Kamera fisik, pemilih layar sistem, HP asli dan identifikasi foto tanaman lapangan masih memerlukan uji terpisah. Lihat [daftar manual](../test/antarmuka.md).

Tanpa opsi lain, pengujian UI mencari Chrome, Edge lalu Chromium yang sudah tersedia. Untuk memilih Edge secara khusus di PowerShell, jalankan perintah berikut.

```powershell
$env:TILIKTUNAS_BROWSER = 'msedge'
npm run test:ui
Remove-Item Env:TILIKTUNAS_BROWSER
```

Jika `TILIKTUNAS_BROWSER` belum diatur, skrip tetap mengenali variabel lama `FLORA_BROWSER`.

### Bukti yang tersedia saat migrasi 0.1.0 (arsip)

| Pemeriksaan | Hasil dan batas pengujian |
|---|---|
| `npm test` | 3 dari 3 tes lulus pada Node.js 24.24.0 di Linux. Tes tidak memerlukan kunci produksi. |
| `node build.js` | HTML mandiri berhasil dibuat ulang dan isinya identik dengan demo sebelumnya. |
| Browser | Pada pengujian awal, WebKit dengan lebar 1.280 dan 390 px berhasil menjalankan alur contoh, simpan, buka ulang, hapus, unggah, crop, pemulihan gambar, analisis lokal, dan tampilan titik. Server lokal dan HTML mandiri diuji. |
| Kamera dan layar | Alur menggunakan stream video simulasi dari Canvas. Izin pengguna, perangkat kamera, pergantian lensa, dan dialog pemilihan layar asli masih perlu diuji. |
| Three.js | Pengunduhan npm dan CDN terhalang di lingkungan awal. Canvas berhasil dirender. Impor paket dan WebGL pada PC pengguna masih perlu dibuktikan. |
| Pl@ntNet dan GBIF | Respons penyedia disimulasikan. Belum ada verifikasi dengan kunci asli, kuota nyata, atau foto tanaman lapangan. |
| Windows dan HP fisik | Peluncur Windows dan perilaku browser pada perangkat asli belum diverifikasi. Lebar viewport ponsel hanya menguji tata letak. |

Tiga kelompok tes otomatis mencakup aset dan konfigurasi privat, validasi format serta ukuran unggahan, lalu respons simulasi Pl@ntNet dan GBIF termasuk batas tiga kandidat, kuota, dan gangguan koneksi. Skrip simulasi antarmuka sementara dari lingkungan awal tidak disertakan. Gunakan [daftar pengujian manual](../test/antarmuka.md) saat memindahkan proyek.

### Urutan verifikasi di mesin tujuan

- [x] Periksa versi Node, pasang dependensi dan jalankan `npm test`. Catat bila jaringan menghalangi unduhan.
- [x] Jalankan `npm start`. Periksa halaman utama serta `/api/status` dan uji tanpa kunci.
- [x] Uji semua contoh, foto biasa, crop, simpan, muat ulang, batal simpan, dan hapus. Coba file rusak, format tidak didukung, dan file lebih besar dari batas.
- [ ] Uji kamera dengan izin diterima lalu ditolak, ganti kamera jika tersedia, hentikan berbagi layar, dan cek bahwa indikator kamera mati setelah capture atau pembatalan.
- [x] Aktifkan **Visual 3D**. Periksa pemuatan modul di Network dan kanvas yang aktif di konsol setelah modul selesai dimuat.
- [ ] Dengan akses yang sesuai, uji satu foto tanaman nyata yang diizinkan melalui Pl@ntNet. Verifikasi skor, kandidat alternatif, tautan GBIF jika tersedia, penolakan gambar, dan pesan kesalahan. Simulasikan kuota habis tanpa menghabiskan kuota sungguhan.
- [x] Bangun ulang HTML mandiri dan ulangi uji dasar. Pastikan file dapat menampilkan contoh saat internet tidak tersedia.

Atribut `data-renderer` pada elemen `#cloud` menunjukkan renderer yang aktif. Pemeriksaan tambahan dapat dilakukan di konsol browser.

```js
const surface = document.querySelector('#cloud canvas')
surface ? (surface.getContext('webgl2') ? 'WebGL 2' : 'Canvas') : 'Buka Visual 3D dahulu'
```

| Gejala | Langkah pemeriksaan |
|---|---|
| `node` tidak dikenali | Pasang Node.js yang memenuhi versi minimum, buka ulang terminal dan periksa `node --version`. |
| npm melaporkan `package.json` tidak ditemukan | Masuk ke direktori yang berisi `server.js` dan `package.json`. |
| `EADDRINUSE` | Periksa apakah server sudah berjalan. Jika perlu, atur `PORT=3001` di `.env`, mulai ulang lalu buka [porta 3001](http://127.0.0.1:3001/). |
| Tombol identifikasi hilang | Pastikan halaman dibuka melalui server. Periksa nama file `.env`, nilai `ready`, dan apakah server sudah dimulai ulang. |
| `ready` aktif tetapi pengenalan gagal | Periksa pesan kunci, jaringan, kuota dan foto. Coba satu daun atau bunga tajam dengan cahaya alami. Pl@ntNet memperingatkan bahwa kualitas identifikasi foto di bawah 800 × 800 px tidak terjamin. |
| Kamera atau layar tidak muncul | Periksa izin situs dan sistem, konteks HTTPS atau loopback, dukungan browser, serta aplikasi lain yang sedang menggunakan kamera. |
| `local` aktif tetapi tampilan masih Canvas | Pastikan `/three.js` berhasil dimuat, lihat pesan konsol dan dukungan WebGL 2. Mulai ulang server jika paket dipasang setelah server aktif. |
| Riwayat terlihat kosong | Periksa origin, profil, mode privat dan izin penyimpanan. Jangan hapus data browser sebelum memeriksa alamat yang dipakai sebelumnya. |
| Persentase hijau terlalu tinggi | Periksa warna latar, pot dan benda lain. Crop ulang sebelum membandingkan. Sesuaikan sensitivitas pada Segmentasi tanaman. |
| Segmentasi tidak tersedia | Periksa pemasangan paket dengan `npm ls @techstark/opencv-js` dan jalankan ulang `npm run build` untuk demo. Periksa dukungan WebAssembly dan Web Worker. |

## 9. Prioritas menuju versi 1.0

Rilis pertama menargetkan alur pemindaian satu tanaman secara menyeluruh di web, termasuk mode tanpa API. **Status versi 1.6.0** tercantum di bawah ini. Pengujian selanjutnya memerlukan perangkat fisik dan akses penyedia.

| Urutan | Pekerjaan | Status |
|---|---|---|
| 1 | Folder, dependensi, server dan build | Terverifikasi lokal, termasuk demo tanpa internet. |
| 2 | Three.js dan perangkat media | WebGL dan Canvas terverifikasi. Kamera, izin dan layar masih memakai simulasi. |
| 3 | Identifikasi foto nyata | Menunggu kunci dan foto yang diizinkan. Uji skor, kandidat, tautan GBIF serta respons tanpa kecocokan. |
| 4 | Penanganan kegagalan | Kode galat HTTP, validasi JPEG, pembatalan, batas waktu, kuota dan respons penyedia diuji dengan simulasi. |
| 5 | Perlindungan riwayat | Validasi data lama, kegagalan penyimpanan, deduplikasi, ekspor, impor dan pemulihan tersedia. |
| 6 | Percobaan segmentasi | Segmentasi HSV dan ekspor masker tersedia. Perlu perbandingan dengan anotasi manual pada foto lapangan yang diizinkan. |
| 7 | Pengukuran | Kalibrasi manual dan ArUco, laporan pembanding dan ekspor CSV tersedia. Uji pada berbagai tanaman dengan penggaris asli masih diperlukan. |

Untuk percobaan selada, simpan foto asli dan mask manual pada resolusi yang sama. Tandai latar, pot dan bayangan secara konsisten. Bandingkan hasil ambang warna dengan anotasi per foto memakai IoU (luas irisan dibagi luas gabungan). Laporkan hasil per kondisi cahaya dan jenis latar. Pisahkan foto satu tanaman dari kelompok uji lain dan jangan menghitung gambar demo sebagai observasi lapangan.

Hal yang masih terbuka mencakup kebutuhan akun dan penyimpanan lintas perangkat, jenis hosting, peran Laravel, ukuran marker, batas galat pengukuran, dan pilihan model. Gunakan hasil pengujian dan skala pemakaian sebagai dasar keputusan. Penambahan framework besar belum diperlukan untuk memverifikasi pemindai awal.

## 10. Roadmap 12 fase

Estimasi merupakan perkiraan awal pengerjaan prototipe oleh satu pengembang dengan bantuan AI. Angka ini mencakup pekerjaan yang sudah dimulai. Total **57–113 hari kerja** belum memperhitungkan siklus tumbuh tanaman, pengumpulan data aktual, pengadaan sensor, atau persiapan keamanan untuk produksi. Estimasi sisa pekerjaan perlu dihitung kembali setelah verifikasi lokal.

| Fase | Modul | Rilis | Kesulitan | Hari | Status saat migrasi |
|---|---|---|---|---|---|
| 01 | Inisialisasi proyek | 1.0 | 2/10 | 1–2 | Fondasi web dan server tersedia |
| 02 | Kamera dan akuisisi gambar | 1.0 | 3/10 | 2–3 | Implementasi tersedia, perlu uji perangkat |
| 03 | Identifikasi tanaman | 1.0 | 4/10 | 2–3 | Tersedia di situs web, uji foto lapangan belum dilakukan |
| 04 | Pemrosesan dan segmentasi | 2.0 | 6/10 | 3–5 | Masker warna, kontur dan kotak batas tersedia di 0.3.0 |
| 05 | Pengukuran fisik | 2.0 | 7/10 | 5–10 | Estimasi tersedia sejak 0.4.0 dan laporan validasi sejak 0.5.0. Uji lapangan masih diperlukan |
| 06 | Pengelolaan tanaman | 3.0 | 4/10 | 2–4 | Profil, foto, perawatan dan jadwal lokal tersedia sejak 0.6.0 |
| 07 | Pemantauan pertumbuhan | 3.0 | 5/10 | 3–5 | Grafik sejak 0.6.0. Timelapse, perbandingan foto dan penanda perlambatan sejak 0.7.0. Uji lapangan masih diperlukan |
| 08 | Persiapan dataset | 4.0 | 7/10 | 3–7 | Pencatatan berat, pemeriksaan pasangan foto dan CSV sejak 0.8.0. Pengumpulan dan evaluasi data lapangan masih diperlukan |
| 09 | Estimasi berat | 4.0 | 9/10 | 7–14 | Regresi luas, uji silang dan ekspor JSON sejak 0.9.0. Evaluasi lapangan dan pembandingan model lanjutan masih terbuka |
| 10 | Prediksi pertumbuhan dan panen | 4.0 | 8/10 | 5–10 | Proyeksi awal berbasis luas, target gram dan galat dua pengamatan sejak 1.0.0. Perlu uji lintas siklus tanam. |
| 11 | Analisis kesehatan visual | 5.0 | 9/10 | 10–20 | Rencana |
| 12 | Smart garden dan IoT | 6.0 | 9/10 | 14–30 | Rencana |

### Versi 1.0 · Pemindai

- **01.** Struktur proyek, frontend responsif, server lokal, konfigurasi, pengujian dan tampilan pemindai. Dashboard pertumbuhan, Python, dan MySQL yang pernah diusulkan belum dibutuhkan untuk menjalankan prototipe.
- **02.** Akses kamera depan atau belakang, pratinjau, ambil frame, layar, file, crop, resize, penanganan izin serta penyimpanan pratinjau.
- **03.** Kandidat spesies dan skor dari Pl@ntNet, alternatif, pengayaan taksonomi GBIF dan riwayat. Database referensi tanaman tersendiri serta nama lokal yang konsisten masih perlu dirancang.

### Versi 2.0 · Segmentasi dan ukuran

- **04.** Validasi hasil OpenCV.js sebelum menambahkan layanan Python FastAPI dan PlantCV. Uji daun bertumpuk, daun pucat, pot hijau, tanah dan latar ramai. Simpan contoh kegagalan.
- **05.** Deteksi marker ArUco, kalibrasi kamera, ubah piksel ke cm dan cm², ukur tinggi dari samping serta lebar dan luas proyeksi dari atas. Tampilkan garis ukur, titik acuan, dan kualitas pengukuran. Bandingkan dengan penggaris asli.

### Versi 3.0 · Kebun digital

- **06.** Buat ID tetap per tanaman, nama panggilan, spesies, tanggal tanam, lokasi, media tanam, galeri, log penyiraman dan pemupukan, serta pengingat. Dua tanaman selada di pot berbeda harus memiliki riwayat terpisah.
- **07.** Hubungkan pengukuran berkala ke ID tanaman. Buat grafik tinggi, lebar, luas proyeksi dan laju pertumbuhan, perbandingan antartanggal, timelapse dan penanda perlambatan. Pengelolaan tanaman bisa dimulai setelah fase 03. Perbandingan ukuran memerlukan hasil fase 05 yang konsisten.

### Versi 4.0 · Dataset dan prediksi

- **08.** Periksa lisensi dataset publik, kumpulkan data kebun sendiri dengan izin, beri label, bersihkan data, lakukan analisis eksploratif, pisahkan data, lalu lakukan normalisasi dan augmentasi yang sesuai. Simpan asal, satuan, dan versi.
- **09.** Latih regresi linear sebagai pembanding, kemudian Random Forest, jaringan saraf berbasis fitur dan CNN gambar. Bandingkan MAE, RMSE dan R² pada data yang sama. Ekspor model, skema fitur dan parameter preprocessing untuk inferensi web.
- **10.** Gunakan histori untuk memprediksi tinggi, berat, laju pertumbuhan dan waktu panen. Uji regresi, kurva pertumbuhan logistik dan pendekatan deret waktu. Tampilkan grafik aktual versus prediksi, rentang ketidakpastian dan galat pada data masa depan.

### Versi 5.0 · Kondisi visual tanaman

- **11.** Deteksi dan hitung daun yang terlihat, bandingkan perubahan warna, cari bercak dan gejala visual yang mungkin terkait penyakit atau nutrisi. Simpan riwayat, contoh kondisi serupa, tingkat keyakinan, dan opsi hasil tidak pasti. Hindari diagnosis pasti dari warna saja. Model membutuhkan dataset kesehatan berlabel tersendiri.

### Versi 6.0 · Smart garden

- **12.** Pertimbangkan ESP32, kelembapan tanah, suhu dan kelembapan udara, intensitas cahaya, kamera terjadwal, MQTT dan WebSocket. Mulai dengan pemantauan sebelum mengaktifkan pompa. Untuk otomatisasi, rancang kalibrasi sensor, kendali manual, batas durasi dan frekuensi, serta kondisi pompa mati saat data kedaluwarsa atau sensor bermasalah. Hubungkan data lingkungan dengan perkembangan tanaman.

## 11. Rancangan pengukuran dan AI

Bagian ini menjelaskan rancangan eksperimen untuk fase berikutnya. Semua angka contoh di bagian ini bersifat ilustratif, kecuali hasil studi yang disebutkan secara eksplisit.

### Objek percobaan dan protokol foto

**Selada (*Lactuca sativa*)** diprioritaskan karena tersedia referensi dataset berpasangan dengan hasil ukur. Pakcoy, kangkung dan bayam merupakan kandidat berikutnya. Cabai, tomat dan Monstera memerlukan evaluasi tersendiri karena bentuk tajuk serta target pengukuran berbeda.

| Sudut | Informasi yang ingin diambil | Hal yang dikendalikan |
|---|---|---|
| Samping atau depan | Tinggi di atas media tanam, lebar siluet | Dasar pengukuran terlihat, pot dikecualikan, kamera tegak lurus dan acuan berada dekat bidang ukur |
| Atas | Diameter tajuk, luas proyeksi dan jumlah daun terlihat | Seluruh tajuk masuk frame, kamera sejajar bidang acuan, hindari bayangan tajam |
| Samping kedua | Lebar pada sumbu lain dan bentuk | Tandai arah foto. Gunakan posisi dan waktu yang konsisten |
| Kamera kedalaman, opsional | Jarak, bentuk permukaan dan perkiraan volume | Kalibrasi sensor dan penyelarasan warna dengan kedalaman |

Untuk tiap sesi, catat ID tanaman, tanggal dan zona waktu, sudut, kondisi cahaya, jarak atau posisi kamera, ukuran marker serta hasil ukur manual. Bila pengukuran diperlukan, usahakan marker tetap terlihat setelah crop. Foto dua sudut dapat menambah informasi bentuk. Rekonstruksi 3D metrik memerlukan parameter kamera dan geometri yang memadai.

### Skala, tinggi dan luas

Untuk pendekatan awal pada bidang yang sama dengan perspektif kecil atau sudah dikoreksi, gunakan hubungan berikut.

```text
s = panjang_marker_cm / panjang_marker_px
tinggi_cm = tinggi_tanaman_px × s
lebar_cm = lebar_tanaman_px × s
luas_proyeksi_cm² = jumlah_piksel_mask × s²
```

Contoh marker 5 cm yang terlihat 120 piksel memberi skala 5/120 cm per piksel. Tinggi siluet 480 piksel menghasilkan estimasi **20 cm**. Ukuran marker 5 cm hanya contoh. Jika referensi tidak terlihat, skala tidak valid atau bidang berbeda terlalu jauh, tampilkan hasil piksel atau minta pengambilan ulang.

Bedakan tinggi tanaman dari tinggi pot. Bedakan luas proyeksi tajuk dari total luas permukaan semua daun. Daun yang bertumpuk saling menutupi. Untuk menguji algoritme, bandingkan mask dengan anotasi manual memakai IoU atau Dice, lalu bandingkan cm dengan pengukuran fisik pada berbagai jarak, sudut dan kondisi cahaya.

### Pertumbuhan dan estimasi berat

```text
laju_tinggi_cm_per_hari = (H2 − H1) / (t2 − t1)
berat_segar_g = β0 + β1 × H + β2 × D + β3 × A + β4 × N
```

- `H` adalah tinggi (cm), `D` diameter tajuk (cm), `A` luas proyeksi (cm²), dan `N` jumlah daun yang terlihat. Koefisien β perlu dipelajari dari pengukuran yang memiliki pasangan data berat segar aktual.
- Gunakan dua waktu berbeda dengan `t2 > t1` dalam hari pada tanaman, metode dan satuan yang sama. Tinggi 10 cm menjadi 13 cm selama enam hari berarti kenaikan rata-rata 0,5 cm/hari.
- Definisikan bagian yang ditimbang, misalnya bagian atas tanaman tanpa akar, pot, media dan air bebas. Catat waktu timbang dan hubungan dengan foto. Jika penimbangan merusak tanaman, gunakan tanaman sampel atau label panen terakhir. Jangan menyalin berat panen ke foto hari sebelumnya.
- Umur dapat dihitung dari tanggal tanam. Prediksi panen memerlukan definisi siap panen, misalnya target berat segar untuk varietas tertentu. Tampilkan data yang belum tersedia sebagai kosong atau belum cukup data.

### Dataset dan evaluasi

[Dataset Wageningen University & Research](https://research.wur.nl/en/datasets/3rd-autonomous-greenhouse-challenge-online-challenge-lettuce-imag/) dari *3rd Autonomous Greenhouse Challenge* mendeskripsikan 388 citra RGB, 388 citra kedalaman, dan data acuan dalam JSON. [DOI dataset](https://doi.org/10.4121/15023088) dapat dipakai untuk menemukan rilisnya. Inventarisasi label, satuan, lisensi, pasangan ID dan kondisi kamera sebelum menggabungkannya dengan data lokal.

Sebagai pembanding, [studi pada empat kultivar selada di Scientific Reports](https://www.nature.com/articles/s41598-026-74684-0) melaporkan RMSE berat segar 30,65 g dengan R² 0,935 dan RMSE diameter 2,17 cm dengan R² 0,892 pada konfigurasi terbaiknya. Studi tersebut juga mencatat akurasi klasifikasi kultivar 96,55–98,28%. **TilikTunas belum memiliki hasil evaluasi independen di lapangan.** Klasifikasi kultivar selada dan pengenalan spesies umum adalah tugas yang berbeda.

Rancangan satu baris pengamatan untuk eksperimen awal, dengan data fiktif.

| plant_id | age_days | height_cm | diameter_cm | projected_area_cm2 | visible_leaves | fresh_weight_g |
|---|---|---|---|---|---|---|
| PL001 | 28 | 18,4 | 24,6 | 342 | 16 | 186 |

1. Pisahkan data pelatihan, validasi dan pengujian berdasarkan individu atau kelompok tanam agar foto yang sangat mirip tidak bocor antarset. Untuk prediksi waktu, evaluasi juga periode yang lebih baru.
2. Hitung parameter normalisasi dari data latih. Terapkan augmentasi hanya pada data latih. Jika mengubah skala gambar, sesuaikan kalibrasi dan label geometrinya.
3. Bandingkan model sederhana dan CNN dengan protokol yang sama. Laporkan MAE dan RMSE dalam satuan target, R², jumlah sampel, rentang target, kultivar, serta hasil uji pada foto HP dari kebun lokal. Untuk waktu panen, laporkan galat dalam hari.
4. Simpan versi model, versi dataset, prosedur pengolahan awal, fitur yang dibutuhkan, serta kondisi penggunaan. Jika spesies atau kondisi foto berada di luar cakupan data, tampilkan keterbatasannya.

## 12. Pengembangan arsitektur dan data

Pilihan di bawah berasal dari rencana produk. Implementasi 1.6.0 memakai arsitektur pada bagian 4. Lakukan perubahan teknologi seiring munculnya kebutuhan yang terukur.

| Lapisan | Arah pengembangan | Kapan dievaluasi |
|---|---|---|
| Antarmuka | JavaScript, Three.js, Canvas. React dan Tailwind CSS pernah diusulkan. | Saat formulir, dashboard dan state antarlayar makin rumit |
| Backend aplikasi | Node.js saat ini. Laravel pernah diusulkan untuk akun, API, jadwal dan notifikasi. | Saat data harus bertahan lintas perangkat atau pekerjaan terjadwal dibutuhkan |
| Data | MySQL untuk relasi, penyimpanan berkas untuk gambar, migrasi terkontrol dari browser | Sebelum membuat registrasi dan histori tanaman permanen |
| Computer vision | Python, FastAPI, OpenCV, PlantCV, NumPy | Eksperimen segmentasi dan kalibrasi |
| Analisis dan visualisasi | Pandas, SciPy, Jupyter, Chart.js | Kurva pertumbuhan, eksplorasi dataset dan laporan |
| Machine learning | Scikit-learn untuk pembanding, TensorFlow dan Keras untuk eksperimen jaringan saraf | Setelah data observasi berlabel siap diuji |
| Perangkat | ESP32, MQTT, WebSocket, sensor dan aktuator | Setelah data lingkungan dan aturan kendali terdefinisi |

### Contoh keluaran yang dituju

Untuk satu selada terdaftar, layar hasil kelak dapat menggabungkan beberapa sumber data. Pisahkan asal dan waktu setiap nilai agar pengguna bisa menilai hasilnya. Contoh ini fiktif.

| Bagian layar | Contoh keluaran | Sumber yang dibutuhkan |
|---|---|---|
| Identitas | Selada, *Lactuca sativa*, Asteraceae | Kandidat Pl@ntNet, pengayaan GBIF dan konfirmasi pengguna |
| Dimensi | Tinggi 18,4 cm, diameter 24,6 cm, luas proyeksi 342 cm² | Foto samping dan atas, mask valid dan kalibrasi |
| Morfologi | 16 daun terlihat | Deteksi atau anotasi daun |
| Umur dan tren | Hari ke-28, tinggi bertambah 0,7 cm/hari | Tanggal tanam dan pengukuran berkala |
| Perkiraan berat | 186 g disertai rentang ketidakpastian bila terkalibrasi | Model selada dan fitur dalam rentang pelatihan |
| Perkiraan panen | Sekitar 10 hari lagi | Kriteria panen serta model pertumbuhan yang tervalidasi |
| Perawatan | Catatan gejala, pengingat atau rekomendasi penyiraman | Riwayat perawatan, kondisi media, model visual atau sensor sesuai kebutuhan |

### Rancangan relasi untuk fase mendatang

Jangan menggabungkan **spesies**, **individu**, dan **hasil pindai** dalam satu identitas. Contoh dua pot selada akan menggunakan satu nama spesies, dua ID tanaman dan banyak catatan foto.

| Entitas usulan | Isi dan relasi utama |
|---|---|
| `species` | Nama ilmiah, nama umum, famili, sumber dan ID eksternal seperti GBIF |
| `plants` | ID individu, pemilik jika ada akun, nama panggilan, spesies terkonfirmasi jika diketahui, tanggal tanam, lokasi dan media |
| `scans` | Waktu, sumber, gambar, sudut, resolusi dan ID tanaman opsional. Pemindaian boleh dilakukan sebelum registrasi. |
| `identifications` | Kandidat per pemindaian, peringkat, skor, penyedia dan pilihan terkonfirmasi pengguna |
| `measurements` | Tinggi, diameter, luas proyeksi, jumlah daun, metode, skala, kualitas dan satuan untuk tiap sesi |
| `care_events` | Penyiraman, pupuk, catatan dan jadwal berikutnya per individu |
| `ground_truth` dan `predictions` | Pisahkan hasil ukur atau timbang aktual dari prediksi. Catat versi model, waktu estimasi dan ketidakpastian. |
| `devices` dan `sensor_readings` | Perangkat, lokasi, waktu pembacaan, nilai, satuan dan status kalibrasi |

Kebutuhan lanjutan mencakup konfirmasi spesies, histori beberapa foto pada satu waktu, ekspor data, pencatatan perlakuan, dan pemisahan gambar pelatihan yang diizinkan dari foto pribadi. Belum ada tabel atau migrasi SQL di paket ini.

## 13. Referensi dan lisensi

| Referensi | Kegunaan |
|---|---|
| [Pl@ntNet API](https://my.plantnet.org/doc/api/identify) dan [ketentuan akses](https://my.plantnet.org/terms_of_use) | Format identifikasi, kualitas foto, atribusi, batas penggunaan. Saat peninjauan, batas gratis yang tercantum adalah 500 permintaan identifikasi per hari. Periksa ulang sebelum peluncuran. |
| [GBIF Species API](https://techdocs.gbif.org/en/openapi/v1/species) | Pencocokan nama dan tautan taksonomi. Nama lokal serta persebaran lebih lengkap adalah opsi lanjutan. |
| [Three.js](https://threejs.org/) dan [versi paket 0.170.0](https://www.npmjs.com/package/three/v/0.170.0) | Pustaka visualisasi interaktif yang digunakan aplikasi. |
| [OpenCV.js untuk JavaScript](https://github.com/TechStark/opencv-js) | Paket `@techstark/opencv-js` untuk segmentasi lokal. Teks Apache-2.0 disertakan dalam build yang memuatnya. |
| [OpenCV ArUco](https://docs.opencv.org/4.13.0/d5/dae/tutorial_aruco_detection.html) | Deteksi penanda dan rancangan kalibrasi fisik. |
| [PlantCV untuk ukuran dan bentuk](https://docs.plantcv.org/en/stable/analyze_size/) serta [marker skala](https://docs.plantcv.org/en/stable/report_size_marker/) | Referensi analisis morfologi dan normalisasi pengukuran. |
| [Dataset WUR](https://doi.org/10.4121/15023088) dan [penelitian selada berbasis RGB](https://www.nature.com/articles/s41598-026-74684-0) | Titik awal perancangan eksperimen berat dan diameter. |

### Atribusi Pl@ntNet

The image-based plant species identification service used, is based on the Pl@ntNet recognition API, regularly updated and accessible through the site [my.plantnet.org](https://my.plantnet.org/).

Font DM Sans dan ikon Lucide mempunyai teks lisensi tersendiri di [LICENSE-font.txt](../LICENSE-font.txt) dan [LICENSE-lucide.txt](../LICENSE-lucide.txt). Paket npm bertanda `private: true`. Lisensi distribusi kode aplikasi sendiri belum ditetapkan. Periksa ketentuan pihak ketiga dan dataset sebelum publikasi.

---

### Sumber metode pada versi 1.0

Lihat [daftar sumber riset dan kaitannya dengan kode TilikTunas](../README.id.md#sumber-riset-dan-metode).

**Langkah berikutnya**

Cetak marker dan bandingkan beberapa pengukuran terhadap penggaris asli. Ulangi pada jarak, sudut dan pencahayaan berbeda. Uji kamera fisik dan pemilihan layar di komputer tujuan. Untuk memeriksa identifikasi langsung, siapkan kunci Pl@ntNet dan pilih foto tanaman yang diizinkan untuk dikirim. Catat hasil tanpa menyimpan kunci atau foto pribadi di repositori.
