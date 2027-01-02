<p align="center">
  <img src="docs/images/tiliktunas.svg" width="88" height="88" alt="Logo TilikTunas">
</p>

<h1 align="center">TilikTunas</h1>

<p align="center">
  <strong>Pantau pertumbuhan tanaman, daun demi daun.</strong>
</p>

<p align="center">
  Pemindai dan jurnal tanaman yang berjalan di browser.
</p>

<p align="center">
  <a href="https://projects.xhmrnz.me/tiliktunas/"><strong>Buka TilikTunas ↗</strong></a>
</p>

<p align="center">
  <a href="https://github.com/xhmrnz/tiliktunas/archive/refs/heads/main.zip"><img src="docs/images/badges/download.svg" alt="Unduh kode sumber dalam format ZIP"></a>
  <a href="package.json"><img src="docs/images/badges/version.svg" alt="Versi v1.6.0"></a>
  <a href="#cara-menjalankan"><img src="docs/images/badges/node.svg" alt="Node.js 22.13 atau lebih baru"></a>
  <a href="#pengujian-dan-dokumentasi"><img src="docs/images/badges/tests.svg" alt="122 tes Node.js lulus"></a>
</p>

<p align="center">
  <a href="README.md">English</a> · <strong>Bahasa Indonesia</strong>
</p>

![Halaman awal TilikTunas dengan pemindai, pilihan sumber foto, dan simulasi](docs/images/pemindai.png)

<p align="center">
  <a href="#cara-menjalankan">Mulai</a> ·
  <a href="#fitur-yang-tersedia">Fitur</a> ·
  <a href="#teknologi">Teknologi</a> ·
  <a href="#cara-kerja">Metode</a> ·
  <a href="#sumber-riset-dan-metode">Riset</a> ·
  <a href="docs/panduan-teknis.md">Panduan teknis</a>
</p>

TilikTunas membantu pekebun mengikuti **tanaman yang sama** dari foto pertama hingga panen. Dari satu foto dan acuan ukuran, pengguna bisa mengukur luas tajuk. Dari foto berulang, pengguna bisa melihat laju pertumbuhan. Jika tersedia hasil timbangan dari tanaman lain, TilikTunas juga bisa memperkirakan berat segar.

Selada menjadi contoh percobaan pertama. Fitur pengukuran dan prediksi masih memerlukan validasi lapangan untuk setiap jenis tanaman, kondisi kamera, dan cara penimbangan.

## Cara menjalankan

Buka [projects.xhmrnz.me/tiliktunas](https://projects.xhmrnz.me/tiliktunas/) di komputer atau HP. Tidak perlu memasang apa pun. Semua fitur tersedia di sana, termasuk identifikasi spesies.

Gunakan **ikon bola dunia** di kanan atas untuk memilih **Bahasa Indonesia** atau **English**. Menu **Tema** di sebelahnya menyediakan **Sistem**, **Terang**, dan **Gelap**. Sistem mengikuti pengaturan perangkat. Tema langsung berubah. Mengganti bahasa memuat ulang halaman, jadi simpan dulu pemindaian yang belum selesai. Browser mengingat kedua pilihan jika penyimpanan lokal tersedia.

Untuk menjalankannya di komputer, gunakan **Node.js 22.13 atau lebih baru** dan npm. [Unduh ZIP kode sumber](https://github.com/xhmrnz/tiliktunas/archive/refs/heads/main.zip), ekstrak, lalu buka terminal di folder yang berisi `package.json`.

```sh
npm ci
npm start
```

Buka [TilikTunas di komputer ini](http://127.0.0.1:3000/). Di Windows, [Jalankan-TilikTunas.cmd](Jalankan-TilikTunas.cmd) juga dapat menyiapkan dependensi dan menjalankan server lokal.

| Ingin mencoba | Langkah |
|---|---|
| Pengukuran tanpa kamera | Buka **Alat lanjutan → Ukur dalam cm** dari halaman awal. Coba ubah sensitivitas dan periksa area terpilih. |
| Pertumbuhan dan panen | Buka [simulasi panen](http://127.0.0.1:3000/#forecast/demo), ubah target dari 280 menjadi 260 cm², lalu pilih **Coba target**. |
| Model berat | Buka [simulasi regresi](http://127.0.0.1:3000/#model/demo), masukkan luas 180 cm² dan bandingkan hasil uji dengan rata-rata. |
| Versi luring | Jalankan `npm run build` setelah instalasi. Buka `TilikTunas.html` tanpa server. Fitur luring memakai penyimpanan browser yang dapat berbeda dari mode server. |

Tautan simulasi di atas memerlukan server lokal yang sedang berjalan. Di versi luring, gunakan tombol pada halaman awal. Contoh Kebun dan model tidak menambahkan catatan ke kebun pribadi.

### Memperbarui TilikTunas

Versi baru tetap bisa membaca Riwayat, Kebun, dan cadangan JSON dari versi sebelumnya.

**Server lokal.** Buka alamat yang sama di profil browser yang biasa dipakai. Jika protokol, nama host dan port tetap sama, TilikTunas dapat membaca Riwayat dan Kebun selama data situs masih tersimpan.

**HTML luring.** Browser bisa menyimpan data secara terpisah untuk setiap berkas HTML. Sebelum memindahkan atau menghapus berkas lama, lakukan langkah berikut.

1. Buka HTML lama di lokasi semula dengan profil browser yang biasa dipakai.
2. Simpan dua cadangan JSON lewat **Riwayat → Ekspor** dan **Kebun → Ekspor kebun**.
3. Buka `TilikTunas.html`. Jika data belum muncul, impor kedua cadangan lewat menu masing-masing.
4. Periksa foto, profil tanaman dan catatan perawatan sebelum menghapus HTML lama. Simpan kedua cadangan di tempat aman.

### Kenali tanaman

Di [situs web](https://projects.xhmrnz.me/tiliktunas/), pilih **Kenali tanaman**, arahkan kamera ke satu daun atau bunga, lalu ambil foto. Aplikasi mengirimnya ke Pl@ntNet dan menampilkan hingga tiga kandidat spesies. Jika skor tertinggi di bawah 5%, aplikasi menampilkan **Tanaman belum dikenali** tanpa menyebut nama. Foto tetap ada, jadi bisa dipotong atau dicoba lagi. Untuk foto yang sudah ada, unggah lalu pilih **Kenali tanaman**.

Dalam Bahasa Indonesia, hasil menampilkan nama yang umum dikenal lebih dulu, misalnya **Singkong** untuk *Manihot esculenta*. Daftar namanya ikut di dalam aplikasi, jadi tetap tersedia saat luring dan berlaku juga untuk riwayat lama. Jika spesies tidak ada di daftar, aplikasi bertanya ke GBIF, lalu memakai nama dari Pl@ntNet atau nama ilmiah. Nama umum bisa berbeda di tiap daerah, jadi nama ilmiah selalu ikut ditampilkan.

Untuk sekitar 150 tanaman yang umum di Indonesia, hasil dan profil Kebun juga menampilkan **Cara merawat**: cahaya, air, dan peringatan jika tanamannya beracun. Isinya diringkas dari NC State Extension dan NParks Singapura, dengan tautan ke halaman sumbernya. Panduan ini bersifat umum, jadi sesuaikan dengan kondisi tanah dan cuaca.

Untuk memakainya di server sendiri:

Pengukuran, jurnal, grafik dan regresi berjalan lokal tanpa kunci API. Untuk mendapatkan kandidat spesies dari foto sendiri, salin [.env.example](.env.example) menjadi `.env`, isi `PLANTNET_API_KEY` dari [Pl@ntNet](https://my.plantnet.org/), lalu mulai ulang server. Simpan kunci di server.

Saat pengguna memilih **Kenali tanaman** di server sendiri, server mengirim JPEG yang disiapkan aplikasi ke Pl@ntNet. Nama ilmiah atau ID takson dapat dikirim ke GBIF untuk mencocokkan takson dan mencari nama umum. Tinjau kandidat dan foto sebelum mengandalkan hasilnya. Contoh berlabel dan hitungan piksel hijau di mode lokal tidak mengidentifikasi spesies.

## Fitur yang tersedia

| Area | Kegunaan |
|---|---|
| Pemindai | Ambil foto kamera, unggah JPG, PNG atau WebP, tangkap layar, pangkas dan tinjau gambar. |
| Segmentasi dan ukuran | Sorot area hijau, ekspor masker PNG, kalibrasi dengan penggaris atau [marker ArUco](output/pdf/Marker-TilikTunas.pdf), ukur lebar, panjang, luas dan jarak dua titik. |
| Riwayat dan validasi | Simpan favorit, cari hasil, bandingkan ukuran dengan penggaris, periksa galat dan unduh laporan CSV. |
| Kebun | Buat profil per individu, catat tanggal tanam dan perawatan, pantau jadwal siram atau pupuk, kelola galeri dan cadangan JSON. |
| Pertumbuhan | Tinjau grafik berdasarkan tanggal foto, bandingkan dua foto, putar timelapse dan ekspor WebM pada browser yang mendukung. |
| Berat dan panen | Catat berat segar, pasangkan dengan foto pada hari yang sama, periksa kualitas data, ekspor CSV dan hentikan pengingat saat panen akhir. |
| Estimasi berat | Latih model lokal, periksa MAE, RMSE dan R², ekspor parameter JSON serta lihat estimasi atau berat aktual pada hasil foto atas yang memenuhi syarat. |
| Proyeksi panen | Simpan target luas atau berat di profil, geser tanggal proyeksi dan lihat kapan target diperkirakan tercapai. |

### Dari satu pot ke proyeksi

1. Buka **Kebun → Tambah tanaman**. Buat profil terpisah untuk setiap pot, meskipun jenis dan namanya sama.
2. Pilih **Pindai tanaman ini**. Ambil foto dari atas dengan acuan pada bidang yang sama dengan objek ukur. Periksa masker, kalibrasi ukuran, simpan dan tautkan foto ke profil dengan tanggal pengamatan yang benar.
3. Ulangi dengan posisi kamera dan kalibrasi yang konsisten. Amati grafik setelah beberapa tanggal. Lima tanggal yang memenuhi syarat membuka proyeksi jangka pendek.
4. Untuk mengumpulkan data berat, ambil foto sebelum pemotongan, lalu timbang tanpa pot, media atau air bebas. Di **Catat berat**, pilih bagian yang ditimbang dan foto atas dari hari itu. Hindari menyalin angka panen ke foto lama.
5. Buka **Alat lanjutan → Estimasi berat** setelah tersedia cukup tanaman. Catat prediksi terlebih dahulu, kemudian bandingkan dengan timbangan pada tanaman lain yang belum dilibatkan dalam pelatihan.

![Contoh proyeksi selada dengan titik hasil ukur, garis proyeksi dan sasaran luas](docs/images/panen.png)

*Simulasi memakai tanggal relatif. Tanggal yang tampil menunjukkan perkiraan tercapainya target ukuran. Kematangan dan kesiapan panen perlu diperiksa langsung.*

## Teknologi

| Komponen | Teknologi dan peran |
|---|---|
| Antarmuka | HTML, CSS responsif dan JavaScript. Canvas, SVG dan kontrol keyboard untuk pemindaian, pengukuran dan grafik. |
| Media | MediaDevices untuk kamera dan layar. Canvas dan MediaRecorder untuk timelapse. |
| Pengolahan citra | [OpenCV.js](https://github.com/TechStark/opencv-js) melalui `@techstark/opencv-js` 5.0.0-release.1 dan Web Worker untuk segmentasi serta deteksi marker. |
| Visualisasi | Three.js 0.170.0, WebGL 2 dan Canvas sebagai cadangan. Bentuk 3D diperkirakan dari satu foto sebagai ilustrasi. Fitur ini tidak mengukur kedalaman fisik. |
| Penyimpanan | `localStorage` untuk Riwayat dan Kebun per browser. JSON untuk cadangan dan model, CSV untuk analisis tabular. |
| Server | [Node.js](server.js) dengan modul HTTP bawaan. [Pl@ntNet](https://my.plantnet.org/doc/api/identify) dan [GBIF](https://techdocs.gbif.org/en/openapi/v1/species) untuk identifikasi opsional. |
| Pemodelan | Perhitungan statistik dan regresi dalam JavaScript, langsung di browser. Tidak memerlukan Python atau GPU khusus. |
| Pengujian | `node:test` dan Playwright Core untuk Chrome dan Edge. Versi dependensi tercatat di [package-lock.json](package-lock.json). |

## Cara kerja

### 1. Mengukur tanaman dari foto

[Segmentasi](public/segment-core.js) mengubah warna ke HSV, menerapkan ambang yang dipengaruhi sensitivitas, lalu menggunakan operasi morfologi *opening* dan penyaringan komponen kecil. Masker dapat ikut menangkap latar hijau atau melewatkan daun yang menguning. Periksa hasil sebelum menyimpan.

- **Kalibrasi manual** menggunakan skala `s = panjang acuan (cm) / panjang acuan (piksel)`. Luas proyeksi dihitung dari jumlah piksel terpilih dikalikan `s²`.
- **Kalibrasi ArUco** memakai empat sudut marker `DICT_4X4_50` ID 0 dan homografi untuk memetakan bidang gambar ke satuan fisik. Ukur sisi cetakan yang sebenarnya. [Kode geometri](public/measure-core.js) menjelaskan transformasinya.
- **Tinggi** memerlukan foto samping terkalibrasi dan konfirmasi bahwa penggaris mengikuti pangkal hingga pucuk. Luas dari atas adalah proyeksi tajuk. Daun yang saling menutupi tidak dapat dipisahkan dari satu tampak atas.

### 2. Menaksir berat segar

[Dataset](public/dataset-core.js) memasangkan satu penimbangan per individu per tanggal dengan foto atas terkalibrasi. Foto hilang, contoh, pasangan yang tidak cocok atau area menyentuh tepi dikeluarkan dari ekspor. Foto samping bersifat opsional.

[Regresi linear kuadrat terkecil](public/model-core.js) mempelajari `berat_g = intersep + kemiringan × luas_cm²` untuk satu spesies dan satu bagian timbang. Setiap putaran uji mengeluarkan seluruh pengamatan satu tanaman. Regresi dan pembanding berupa rata-rata berat dilatih pada tanaman yang tersisa.

| Metrik | Cara membaca |
|---|---|
| MAE | Rata-rata selisih mutlak terhadap timbangan, dalam gram. |
| RMSE | Akar rata-rata kuadrat selisih, lebih peka terhadap kesalahan besar. |
| R² | Perbandingan galat kuadrat dengan variasi berat aktual. Nilai ideal 1, dapat negatif dan tidak terdefinisi bila semua berat sama. |

TilikTunas mensyaratkan sedikitnya lima tanaman berbeda, kemiringan positif, MAE regresi lebih kecil dari MAE pembanding, serta luas masukan dalam rentang pelatihan. [Estimasi pada hasil pindai](public/scan-estimate.js) mengecualikan seluruh riwayat tanaman yang sedang dinilai. Berat aktual untuk bagian dan tanggal yang sesuai mendapat prioritas. Estimasi tidak disimpan sebagai hasil timbangan.

<details>
<summary>Lihat contoh hasil uji silang dari data simulasi</summary>

![Metrik dan grafik perbandingan pada simulasi berat](docs/images/model.png)

</details>

### 3. Memproyeksikan pertumbuhan

[Perhitungan proyeksi](public/forecast-core.js) memakai rata-rata luas harian dari lima tanggal terbaru. Kemiringan garis mengikuti jarak hari kalender. Proyeksi dimulai dari pengukuran terakhir dengan rumus `luas nanti = luas terakhir + laju harian × jumlah hari`.

TilikTunas memeriksa kenaikan pada lima dan tiga tanggal terakhir. Periode proyeksi dibatasi oleh rentang lima pengamatan dan maksimal 14 hari setelah foto terakhir. Galat dihitung dengan memperkirakan pengamatan keempat dan kelima dari data yang tersedia sebelumnya. Target berat dikonversi menjadi luas hanya jika model yang sesuai lolos pemeriksaan.

**Batas penggunaan** — Lima tanaman, lima tanggal dan jangka 14 hari adalah pilihan desain percobaan TilikTunas. Uji internal dan dua perbandingan historis belum membuktikan akurasi di lahan baru. Uji kembali pada tanaman dan siklus tanam terpisah sebelum memakai estimasi untuk keputusan budidaya.

## Sumber riset dan metode

Referensi berikut menjelaskan dasar pemilihan metode dan alternatif penelitian. Model lokal memakai data Kebun pengguna. TilikTunas tidak menyertakan bobot model dari publikasi berikut.

| Sumber | Hubungannya dengan TilikTunas |
|---|---|
| Jung dkk. (2015), [Image Processing Methods for Measurement of Lettuce Fresh Weight](https://doi.org/10.5307/JBE.2015.40.1.089) | Membandingkan analisis citra daun dengan timbangan. Penelitian memakai kalibrasi polinomial, sedangkan TilikTunas memulai dengan regresi linear luas proyeksi. |
| Hemming dkk. (2021), [Wageningen University & Research, Online Challenge Lettuce Images](https://doi.org/10.4121/15023088) | Contoh dataset citra RGB, kedalaman dan data acuan selada untuk merancang pengujian. |
| Gong dkk. (2026), [Prediksi sifat morfologi selada dari citra RGB](https://www.nature.com/articles/s41598-026-74684-0) | Pembanding metode jaringan saraf konvolusional. Hasil penelitian tersebut tidak menyatakan akurasi TilikTunas. |
| OpenCV, [ambang HSV](https://docs.opencv.org/4.x/da/d97/tutorial_threshold_inRange.html), [deteksi ArUco](https://docs.opencv.org/4.x/d5/dae/tutorial_aruco_detection.html) dan [homografi](https://docs.opencv.org/4.x/d9/dab/tutorial_homography.html) | Dasar segmentasi warna, pendeteksian empat sudut dan koreksi perspektif pada bidang acuan. |
| [NIST/SEMATECH, Least Squares](https://www.itl.nist.gov/div898/handbook/pmd/section4/pmd431.htm) dan [LeaveOneGroupOut](https://scikit-learn.org/stable/modules/generated/sklearn.model_selection.LeaveOneGroupOut.html) | Dasar estimasi koefisien dan pemisahan data uji menurut individu. Implementasi TilikTunas menggunakan JavaScript sendiri. |
| Hyndman dan Athanasopoulos, [Forecasting: Principles and Practice, bab 5](https://otexts.com/fpp3/toolbox.html) | Metrik kesalahan dan evaluasi berurutan yang hanya memakai data sebelum tanggal yang diprediksi. |

## Data pribadi dan pencadangan

Riwayat dan Kebun tersimpan di browser yang dipakai. Sebelum berpindah perangkat atau membersihkan penyimpanan, ekspor **dua berkas JSON** melalui Riwayat dan Kebun. Cadangan Riwayat memuat pratinjau foto. Cadangan Kebun memuat profil, lokasi, perawatan, tautan foto, penimbangan dan target. Simpan pula foto asli jika diperlukan untuk riset.

CSV berat tidak memuat foto atau catatan pribadi, tetapi masih memuat ID, spesies dan tanggal. Periksa isinya sebelum dibagikan. Hindari memasukkan `.env`, foto pribadi dan hasil ekspor ke Git. Server ditujukan untuk pemakaian lokal.

## Pengujian dan dokumentasi

```sh
npm test
npm run test:ui
```

Versi 1.6.0 diuji dengan 128 tes Node.js dan pengujian antarmuka Chrome di Windows. Pengujian mencakup server lokal, situs web, dan HTML luring. Kamera, layanan identifikasi dan data tanaman memakai simulasi. Situs web versi 1.2.0 sudah diperiksa dengan layanan Pl@ntNet asli memakai tiga gambar contoh. Identifikasi dengan kamera HP fisik belum diuji. Pengujian ponsel menggunakan emulasi lebar layar.

- [Panduan teknis lengkap](docs/panduan-teknis.md) memuat struktur proyek, kontrak API, format cadangan, rumus dan roadmap.
- [Skenario uji manual](test/antarmuka.md) mencakup perangkat fisik dan validasi lapangan.
- [Lisensi DM Sans](LICENSE-font.txt) dan [lisensi ikon Lucide](LICENSE-lucide.txt) disertakan dalam repositori. Nama tanaman di [plant-names.js](public/plant-names.js) berasal dari kontribusi komunitas [iNaturalist](https://www.inaturalist.org/taxa). Lisensi distribusi kode aplikasi belum ditetapkan.

### Atribusi Pl@ntNet

The image-based plant species identification service used, is based on the Pl@ntNet recognition API, regularly updated and accessible through the site [my.plantnet.org](https://my.plantnet.org/).
