# Uji antarmuka TilikTunas

Gunakan browser dengan ukuran desktop dan HP.

1. Pilih Monstera. Periksa label Contoh, nama ilmiah, famili, dan persentase piksel hijau di Ukur tanaman dan detail lain. Jadikan favorit, buka Riwayat dan aktifkan Favorit. Buka hasil, hapus, lalu periksa Riwayat.
2. Unggah public/sample0.webp. Pilih Potong foto, geser batas kiri, dan gunakan potongan. Pastikan lebar foto berubah. Tekan Foto awal dan pastikan resolusi kembali.
3. Pilih Simpan analisis warna. Buka ulang halaman dan periksa Riwayat. Pastikan hasil lokal tidak mencantumkan prediksi spesies.
4. Pilih kamera dan berikan izin. Uji pergantian kamera bila tersedia lalu ambil foto. Periksa indikator kamera padam setelah pengambilan. Ulangi pada Tangkap layar di browser desktop. Tolak izin pada percobaan berikutnya dan pastikan unggah tetap berfungsi.
5. Pilih Visual 3D dan seret gambar. Uji tombol perbesar, perkecil, dan Foto 2D. Jalankan juga tanpa internet. Untuk membedakan mode render, buka konsol DevTools saat Visual 3D terbuka dan jalankan `document.querySelector('#cloud canvas').getContext('webgl2')`. Hasil berupa konteks WebGL jika Three.js aktif dan null untuk Canvas 2D.
6. Untuk pengujian dengan kunci yang valid, kirim foto satu tanaman. Pastikan kandidat muncul atau ada pesan jika layanan tidak menemukan kecocokan. Jangan gunakan gambar berisi informasi pribadi.

## Pemeriksaan tambahan versi 0.2.0

7. Jalankan `npm run test:ui` setelah `npm ci`. Pengujian memakai Chrome atau Edge dengan profil sementara. Kamera dan layar menggunakan Canvas. Lakukan uji perangkat asli pada langkah 4 secara terpisah.
8. Pilih Selada dan aktifkan **Sorot hijau**. Periksa apakah bagian hijau tampak terang dan bagian lain lebih gelap. Bandingkan dengan angka di panel. Ulangi dengan foto yang dipotong. Saat membuka ulang foto pribadi, perhatikan perbedaan penghitungan ulang pada pratinjau kecil.
9. Buka **Visual 3D** dan putar contoh Monstera satu lingkaran penuh. Pot harus bulat dan daun tampak di semua sisi. Periksa juga foto biasa, yang putarannya terbatas. Coba halaman server dan HTML hasil build saat offline. WebGL yang tersedia seharusnya mengisi atribut `data-renderer` pada `#cloud` dengan `webgl`. Ulangi pada browser tanpa WebGL dan periksa nilai `canvas`. Pastikan geser, perbesar dan kembali ke foto berfungsi pada kedua renderer.
10. Di **Riwayat**, coba pencarian nama ilmiah dan filter sumber. Uji **Ekspor** hanya pada profil uji dengan contoh bawaan. Buka profil kosong dan impor file yang baru dibuat. Pastikan favorit kembali dan impor kedua tidak membuat duplikat. Uji file JSON yang rusak dan pastikan riwayat lama tetap utuh.
11. Untuk pengujian kegagalan, pakai simulasi bawaan di `npm test` dan `npm run test:ui`. Hindari mengubah data asli pada profil pribadi. Pastikan foto tetap dapat ditinjau setelah pembatalan identifikasi dan permintaan yang dibatalkan tidak menambah riwayat.
12. Saat ada kunci, cek label **Kunci Pl@ntNet terpasang** sebelum identifikasi pertama. Gunakan hanya foto yang diizinkan untuk dikirim. Periksa perubahan label setelah respons sukses dan tombol analisis lokal sesudah layanan gagal.


## Segmentasi 0.3.0

13. Buka **Alat lanjutan → Pisahkan dari latar**. Bandingkan kontur daun dan lubang dengan foto asli. Pot seharusnya hilang pada **Tanpa latar**. Unduh kedua jenis PNG dan periksa transparansi dan warna masker.
14. Pilih contoh Selada. Buka **Ukur tanaman dan detail lain → Segmentasi** dan coba sensitivitas 0, 50 dan 100. Periksa kotak, luas, peringatan tepi foto, warna dan penggeser **Bandingkan**. Simpan ringkasan dan pastikan Riwayat hanya mempunyai satu catatan untuk pemindaian itu.
15. Ulangi pada unggahan. Klik **Gunakan hasil** lalu **Simpan analisis**. Pastikan tombol **Segmentasi pratinjau** tidak menimpa ringkasan yang sudah disimpan. Potong foto baru setelah menerapkan seleksi sementara dan pastikan pengukuran sebelumnya hilang.
16. Coba gambar merah tanpa daun. Pastikan layar memberi panduan dan menonaktifkan tombol unduh. Ulangi uji foto dalam HTML mandiri tanpa internet. Jalankan pada HP fisik untuk memeriksa performa, navigasi dan geser dengan sentuhan.
17. Sebelum menggunakan data untuk perbandingan pertumbuhan, kumpulkan foto berizin dan anotasi manual. Uji latar hijau, cahaya redup, daun kuning dan tumpang tindih secara terpisah. Jangan menafsirkan area piksel sebagai ukuran sentimeter.

## Pengukuran 0.4.0

18. Buka **Alat lanjutan → Ukur dalam cm**. Pastikan keempat sudut marker terdeteksi, garis dimensi dan satuan terlihat, serta simulasi tidak masuk riwayat. Uji perubahan skala dan kembalikan ke 5 cm.
19. Unduh marker dari halaman pengukuran dan ulangi saat demo HTML luring. Cetak dengan skala 100%, verifikasi sisi hitam dan garis uji. Tempatkan penanda sejajar dengan tajuk. Bandingkan lebar objek yang diketahui dengan hasil TilikTunas, lalu ulangi setelah mengubah jarak dan sudut kamera.
20. Unggah gambar tanpa marker dan periksa bahwa centang simpan pengukuran belum aktif. Masukkan panjang acuan, tandai dua titik, geser titik dan uji masukan tidak valid. Gunakan penggaris untuk mengukur jarak yang berbeda dari acuan. Ulangi pada foto samping untuk tinggi.
21. Buka **Bandingkan dengan penggaris asli** dan masukkan pengukuran independen. Cek selisih pada layar, riwayat setelah muat ulang, ekspor dan impor. Pastikan acuan tidak terbawa ke foto baru. Uji hasil lama dengan kalibrasi yang belum lengkap dan pastikan hasil tersimpan tetap utuh.

22. Saat belum ada pengukuran, buka **Alat lanjutan → Validasi ukuran → Lihat contoh laporan**. Periksa enam foto, MAE 0,57 cm, perbandingan metode, filter serta tidak adanya ekspor contoh. Tutup laporan dan periksa bahwa Riwayat tetap sama.
23. Buka **Validasi ukuran** dari foto pribadi terukur. Isi ID tanaman, sudut, cahaya, jarak kamera dan ukuran penggaris yang searah. Coba koma desimal dan masukan salah. Simpan dan muat ulang. Pastikan foto, kalibrasi, ukuran estimasi dan favorit tetap sama.
24. Ulangi dengan dua metode pada tanaman yang sama. Uji filter dan hitung selisih manual untuk mencocokkan MAE, MAPE, RMSE dan bias. Kosongkan pembanding satu foto. Pastikan foto itu masih terlihat di **Belum dibandingkan**, tanpa mengubah rata-rata foto lainnya.
25. Unduh CSV dengan filter aktif dan periksa bahwa ID, jumlah baris dan data pengukuran sesuai serta tidak ada foto. Uji ekspor JSON dan impor ke profil terpisah. Ubah pembanding di tab kedua dan periksa bahwa laporan tab pertama ikut berubah.
26. Buka Kebun saat kosong. Periksa contoh kebun, enam tanggal, perubahan ukuran dan navigasi grafik melalui sentuhan serta keyboard. Tutup dan pastikan contoh tidak masuk penyimpanan.
27. Buat dua profil dengan spesies yang sama. Tambah lokasi, media, tanggal tanam dan jadwal berbeda. Ubah nama satu profil. Periksa pencarian, pengingat hari ini dan filter perawatan. Tambah, ubah dan hapus satu catatan. Jadwal jenis lainnya harus tetap.
28. Tautkan dua foto terukur ke satu profil pada tanggal berbeda. Cek perubahan dan rata-rata per hari. Tambahkan foto pada tanggal yang sama untuk memeriksa nilai rata-rata. Konfirmasi tinggi pada foto samping dengan penggaris. Pastikan foto tanpa ukuran hanya masuk galeri. Uji juga alur Pindai tanaman ini.
29. Lepas satu foto dan tautkan ke pot kedua. Pastikan satu foto tidak muncul di kedua profil. Hapus profil pertama lalu periksa kembali Riwayat. Hasil asli dan profil kedua harus tetap ada.
30. Ekspor Kebun dan Riwayat. Di profil browser uji terpisah, impor Kebun dahulu, lalu Riwayat. Pastikan foto yang tadinya tidak tersedia muncul dan grafik pulih. Ulangi impor, cek duplikat, lalu ubah jadwal pada tab lain.
31. Buka Kebun dan coba simulasi enam foto. Tekan **Timelapse**, uji putar, jeda, pengulangan, empat kecepatan dan tombol panah. Ulangi di HP dan HTML luring. Pastikan menutup penampil menghentikan pemutaran dan tidak mengubah data Kebun.
32. Tautkan foto dari beberapa tanggal dan sudut pada satu profil. Tambahkan dua foto pada tanggal yang sama. Uji filter, periksa urutan pengamatan, lalu pilih dua tanggal dari sudut yang sama. Coba tampilan berdampingan dan penggeser batas. Periksa selisih, persentase, dan laju per hari dengan perhitungan manual.
33. Coba dua metode kalibrasi, tepi foto terpotong dan foto samping tanpa konfirmasi tinggi. Pastikan perubahan angka tidak disimpulkan dari pengukuran yang tidak sebanding.
34. Uji penanda perlambatan dengan lima tanggal, jarak hari tidak sama, laju positif, nol dan negatif. Periksa tanggal dan kedua laju dalam ringkasan. Pastikan metode bercampur dan area menyentuh tepi memicu keterangan kualitas.
35. Uji ekspor WebM dari tab aktif. Batalkan, ulangi hingga selesai lalu putar berkas. Periksa urutan, foto pertama dan terakhir, tanggal, tanda simulasi serta rasio gambar. Ulangi saat beralih tab. Video yang dibatalkan tidak boleh diunduh.

### Berat dan panen

36. Buka Alat lanjutan dan pilih Dataset berat. Saat kebun kosong, pastikan ekspor tidak aktif. Coba simulasi, ubah sumbu grafik dan pilih titik lewat keyboard. Tutup contoh dan pastikan kebun tetap kosong.
37. Buat dua pot bernama sama. Tautkan foto atas dan samping dari dua tanggal berbeda. Konfirmasi garis tinggi pada satu foto samping. Periksa pilihan foto menurut pot dan tanggal, lalu simpan berat dengan dan tanpa foto. Coba angka nol, desimal koma, tanggal ganda dan tanggal sebelum tanam.
38. Tandai panen akhir, muat ulang dan periksa umur di profil, filter tanaman dipanen serta pengingat. Coba menambah penimbangan sesudah panen akhir. Hapus atau batalkan tanda panen dan periksa jadwal kembali.
39. Saring bagian, spesies, tahap dan status. Bandingkan grafik, total berat panen dan jumlah baris CSV. Pastikan foto menyentuh tepi, tanpa kalibrasi, hilang atau tanpa pasangan tidak masuk CSV. Periksa bahwa tinggi kosong tanpa foto samping dan tidak ada foto, lokasi atau catatan pribadi dalam CSV.
40. Ekspor kedua cadangan. Pulihkan Kebun dahulu dalam profil browser kosong. Status foto hilang harus berubah sesudah Riwayat diimpor. Ubah sudut foto yang dipakai dan batalkan konfirmasi, lalu ulangi dan setujui. Pastikan angka timbangan tidak hilang dan ekspor mengikuti status terbaru.
41. Ulangi alur pada layar sempit dan HTML luring. Periksa bahwa formulir dapat digulir dan tombol simpan dapat dijangkau. Gunakan timbangan fisik dan bandingkan beberapa nilai asli dengan ekspor sebelum memulai pengumpulan data lapangan.

### Estimasi berat

42. Buka Estimasi berat dari Dataset berat. Coba simulasi tanpa tanaman pribadi. Pilih titik dengan Tab dan bandingkan regresi dengan rata-rata. Periksa kelengkapan delapan baris tabel dan pastikan simulasi tidak memiliki ekspor model.
43. Siapkan sekurangnya lima tanaman berbeda dengan spesies dan bagian yang sama. Ulangi dengan empat tanaman dan banyak tanggal. Pastikan tombol pelatihan hanya aktif saat minimal lima individu memenuhi syarat.
44. Latih model, ubah spesies dan bagian, lalu periksa bahwa metrik dan prediksi lama hilang. Uji data dengan luas konstan, berat konstan dan tren menurun. Model yang belum layak tidak boleh menyediakan perkiraan atau ekspor.
45. Pilih foto atas tanaman baru dan bandingkan hasil dengan rumus. Coba angka desimal koma, nilai nol, huruf, kedua batas luas dan nilai di luar rentang. Periksa bahwa perubahan luas membatalkan pilihan foto dan menghapus perkiraan sebelumnya.
46. Unduh JSON dan periksa koefisien, satuan, batas luas, metrik dan spesies. Pastikan tidak ada ID tanaman, foto, lokasi atau catatan. Tutup dan buka kembali halaman. Kebun dan Riwayat tidak berubah akibat pelatihan.
47. Ulangi di HTML luring serta layar kecil. Untuk uji lapangan, sisihkan tanaman baru, catat prediksinya dahulu lalu bandingkan dengan timbangan asli pada hari yang sama.

### Target panen dan estimasi di hasil pindai

48. Pilih Proyeksi panen di Alat lanjutan. Coba 200, 260 dan 5.000 cm² pada simulasi. Periksa pesan sudah tercapai, tanggal proyeksi dan target di luar periode. Geser tanggal dengan keyboard. Simulasi tidak boleh mengubah Kebun.
49. Pada lima tanggal pengukuran atas, simpan target, muat ulang, ubah profil dan impor cadangan. Pastikan target bertahan dan Hapus target tidak menghilangkan pengukuran. Uji pula tanggal tidak berurutan, foto di tepi, metode bercampur dan pengamatan lama.
50. Periksa estimasi dari foto baru pada spesies yang sama dengan sedikitnya lima tanaman lain. Ganti bagian timbang. Pastikan foto samping, foto tanpa profil dan model lemah tidak menghasilkan estimasi. Bandingkan foto yang sudah ditimbang dengan berat aktual.
51. Coba target gram di luar rentang regresi, lalu target dalam rentang. Tandai panen akhir dan periksa bahwa proyeksi serta pengingat berhenti. Uji ulang pada HTML luring.
52. Untuk uji di luar simulasi, simpan hasil proyeksi sebelum memotret kembali tanaman. Bandingkan luas aktual dan hari tercapainya target. Catat kondisi pencahayaan dan kematangan secara terpisah.

## Pembaruan ke TilikTunas

53. Siapkan Riwayat dan Kebun di versi lama dengan profil browser khusus pengujian. Buka TilikTunas pada protokol, host dan port yang sama. Pastikan foto, tautan ke profil dan catatan perawatan tetap tersedia tanpa impor.
54. Ikuti [langkah pembaruan HTML luring](../README.id.md#memperbarui-tiliktunas) di profil uji. Periksa nama aplikasi di tab dan halaman awal, nama berkas ekspor berawalan `tiliktunas-` serta isi kedua cadangan setelah dipulihkan. Unduh `Marker-TilikTunas.pdf` dan pastikan dapat dibuka.

## Bahasa dan tema

Untuk versi 1.1.0, gunakan profil browser khusus pengujian. Uji situs statis dan server lokal. Ulangi pemeriksaan pada `TilikTunas.html` tanpa koneksi internet. Bandingkan hasil pada layar desktop dan lebar 320–390 px. Setiap alamat dapat memiliki penyimpanan tersendiri.

55. Buka halaman awal tanpa parameter bahasa dan tanpa preferensi tersimpan. Periksa ikon bola dunia **ID**, judul **Kenali tanaman** dan pilihan **Sistem**. Coba kedua pemilih dengan tombol Tab, panah dan Enter. Pastikan indikator fokus terlihat dan bilah atas tidak terpotong.
56. Ubah tema perangkat saat halaman terbuka. Pada **Sistem**, tampilan harus mengikuti perubahan tanpa memuat ulang. Coba **Terang** lalu **Gelap**. Pada masing-masing pilihan, ganti kembali tema perangkat dan pastikan aplikasi mempertahankan tema pilihan. Periksa teks, grafik, formulir dan dialog. Foto dan warna masker harus tetap sama.
57. Dari `#model/demo`, pilih **English** pada ikon bola dunia. Setelah halaman dimuat ulang, periksa rute, kode **EN**, judul tab, tombol dan pilihan **System**, **Light**, **Dark**. Bandingkan angka desimal dan format tanggal dengan Bahasa Indonesia di simulasi model dan proyeksi panen. Nilai dan satuan harus tetap sama.
58. Unggah `public/sample0.webp`, lalu ganti bahasa saat meninjau foto. Batalkan pada peringatan dan pastikan foto serta bahasa awal bertahan. Coba lagi dan setujui peringatan. Periksa bahwa pemindaian yang belum disimpan hilang tanpa menambah entri Riwayat. Ulangi dari tampilan segmentasi.
59. Simpan contoh di Riwayat serta profil dan catatan perawatan di Kebun. Pilih **English** dan **Dark**. Tutup dan buka lagi alamat yang sama di profil yang sama. Periksa bahwa pilihan bertahan dan data asli tetap utuh. Di penyimpanan browser, pastikan `tiliktunas-language` berisi `en` dan `tiliktunas-theme` berisi `dark`. Uji perubahan tema dari tab kedua yang berbagi penyimpanan.
60. Coba alamat dengan akhiran `?lang=id#forecast/demo` saat preferensi bahasa berisi `en`. Periksa bahwa simulasi terbuka dalam Bahasa Indonesia. Di profil uji yang memblokir penyimpanan situs, ganti bahasa dan pastikan parameter `lang` mempertahankan bahasa yang dipilih setelah pemuatan ulang. Pastikan tema tetap dapat diganti pada halaman aktif.
61. Buka situs web di HP asli. Pilih **Kenali tanaman**, beri izin kamera, lalu foto satu daun. Pastikan hasil muncul tanpa langkah tambahan, dengan nama dan tingkat keyakinan. Periksa skor serta tautan GBIF di **Ukur tanaman dan detail lain**. Pilih **Tambah ke Kebun**, lalu catat penyiraman dengan **Sudah disiram**. Coba juga foto benda selain tanaman dan pastikan pesan kesalahan tampil serta foto tetap bisa dikirim ulang.
62. Pilih contoh Tomat. Hasil harus memuat **Cara merawat** dengan cahaya, air, peringatan daun beracun dan tautan sumber. Periksa bagian yang sama di profil Kebun untuk tanaman dengan spesies yang dikenal.
