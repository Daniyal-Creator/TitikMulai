# Plan: backend dan fitur TitikMulai

|              |                                                                                                    |
| ------------ | -------------------------------------------------------------------------------------------------- |
| Status       | Disetujui 26 Desember 2026                                                                         |
| Tanggal      | 26 Desember 2026                                                                                   |
| Acuan        | [PRD v1.2](PRD.md), [Tech Spec v1.0](TECH-SPEC.md), [CONTEXT.md](../CONTEXT.md), [docs/adr/](adr/) |
| Batas _live_ | 4 Januari 2027. Kode dibekukan 6 Januari 2027, 23.59 WIB                                           |

Plan ini mencatat hasil sesi grilling 26 Desember 2026. Rumus, skema tabel, dan bentuk API tetap mengikuti Tech Spec. Dokumen ini hanya menulis pilihan, perbedaan dari Tech Spec, dan urutan pengerjaannya.

## Masalah

Tampilan TitikMulai sudah jadi, tetapi belum ada yang benar-benar bekerja. Calon Pemilik Usaha yang menulis Brief Usaha selalu mendapat skor 62/100 yang sama, di Titik mana pun. Peta, Titik Alternatif, omzet, laporan, dan pengiriman WhatsApp juga masih contoh. Tidak ada backend, database, maupun data Kota Bogor.

## Solusi

Calon Pemilik Usaha menulis Brief Usaha, memilih Titik di Kota Bogor, lalu mendapat hasil yang dihitung dari data nyata: Skor Kecocokan Lokasi, Peringkat Kota, rincian Faktor, Titik Alternatif, Peta Blok, Estimasi Omzet, dan Laporan Lokasi. Agen berhenti di tiga Gerbang Persetujuan, dan setiap angka bisa ditelusuri di log _tool call_. Alur ini tetap selesai walaupun AI sedang mati.

## User story

### Brief Usaha dan Titik (F1)

- **US1.** Sebagai Calon Pemilik Usaha, saya ingin menulis rencana usaha dengan bahasa sehari-hari, supaya tidak perlu memahami istilah analisis.
- **US2.** Sebagai Calon Pemilik Usaha, saya ingin memilih Titik dengan mengeklik peta, supaya bisa menilai tempat incaran saya.
- **US3.** Sebagai Calon Pemilik Usaha, saya ingin mencari Titik lewat nama jalan atau tempat, supaya tidak perlu menggeser peta.
- **US4.** Sebagai Calon Pemilik Usaha, saya ingin ditanya balik bila Jenis Usaha belum jelas, supaya agen tidak menebak.
- **US5.** Sebagai Calon Pemilik Usaha, saya ingin diberi tahu bila jenis usaha saya belum didukung, supaya tidak menerima hasil yang keliru.
- **US6.** Sebagai Calon Pemilik Usaha, saya ingin tetap bisa memulai tanpa menyebut modal, supaya tidak terhambat.
- **US7.** Sebagai Calon Pemilik Usaha, saya ingin tahu bila Titik berada di luar Wilayah Layanan dan bisa pindah ke titik terdekat, supaya bisa melanjutkan.
- **US8.** Sebagai Calon Pemilik Usaha, saya ingin tahu bila Titik berada di sungai, makam, atau rel beserta alasannya, supaya tidak menilai tempat yang mustahil dipakai.

### Rencana Agen (F2)

- **US9.** Sebagai Calon Pemilik Usaha, saya ingin melihat bobot sebelum dan sesudah disesuaikan beserta alasannya, supaya tahu cara lokasi saya dinilai.
- **US10.** Sebagai Calon Pemilik Usaha, saya ingin mengubah bobot dan radius, supaya analisis sesuai prioritas saya.
- **US11.** Sebagai Calon Pemilik Usaha, saya ingin analisis baru berjalan setelah saya menekan Jalankan, supaya kendali tetap pada saya.
- **US12.** Sebagai Calon Pemilik Usaha, saya ingin tahu bila usulan agen dipangkas oleh aturan, supaya prosesnya transparan.
- **US13.** Sebagai Calon Pemilik Usaha, saya ingin mengonfirmasi modal bila hasil bacanya meragukan, supaya Estimasi Omzet tidak salah skala.

### Analisis, Titik Alternatif, dan Peta Blok (F3)

- **US14.** Sebagai Calon Pemilik Usaha, saya ingin melihat log _tool call_ berjalan langsung, supaya tahu apa yang sedang dikerjakan.
- **US15.** Sebagai Calon Pemilik Usaha, saya ingin melihat Skor Kecocokan Lokasi, label, dan Peringkat Kota, supaya cepat memahami posisi Titik saya.
- **US16.** Sebagai Calon Pemilik Usaha, saya ingin melihat rincian enam Faktor, sumbernya, dan tanda estimasi, supaya bisa memeriksa hasilnya.
- **US17.** Sebagai Calon Pemilik Usaha, saya ingin melihat sampai tiga Titik Alternatif beserta alasannya, supaya punya pembanding.
- **US18.** Sebagai Calon Pemilik Usaha, saya ingin diberi tahu bila Titik saya sudah yang terbaik di radius itu, supaya tidak mencari sia-sia.
- **US19.** Sebagai Calon Pemilik Usaha, saya ingin melihat kompetitor dan pusat aktivitas di peta, supaya memahami lingkungannya.
- **US20.** Sebagai Calon Pemilik Usaha, saya ingin melihat Status Lahan dan Jenis Usaha terbaik tiap Blok, supaya bisa menjelajah kota.
- **US21.** Sebagai Calon Pemilik Usaha, saya ingin mengeklik Blok dan membaca ringkasannya, supaya tahu alasan statusnya.
- **US22.** Sebagai Calon Pemilik Usaha, saya ingin membaca catatan bila data di sekitar Titik tipis, supaya tidak terlalu percaya pada skornya.

### Estimasi Omzet (F4)

- **US23.** Sebagai Calon Pemilik Usaha, saya ingin melihat omzet pesimis, moderat, dan optimis, supaya tidak terpaku pada satu angka.
- **US24.** Sebagai Calon Pemilik Usaha, saya ingin mengubah skala toko, porsi pembeli, belanja, dan harga per transaksi, supaya asumsinya sesuai keadaan saya.
- **US25.** Sebagai Calon Pemilik Usaha, saya ingin omzet dihitung ulang saat asumsi berubah, supaya langsung melihat pengaruhnya.
- **US26.** Sebagai Calon Pemilik Usaha, saya ingin omzet dikunci hanya setelah saya setujui, supaya laporan memuat asumsi yang saya periksa.

### Laporan Lokasi dan pengiriman (F5)

- **US27.** Sebagai Calon Pemilik Usaha, saya ingin mengunduh Laporan Lokasi berbentuk PDF, supaya bisa menyimpannya.
- **US28.** Sebagai Calon Pemilik Usaha, saya ingin melihat pratinjau pesan yang sama persis dengan yang akan dikirim, supaya tidak ada kejutan.
- **US29.** Sebagai Calon Pemilik Usaha, saya ingin memperbaiki nama dan nomor sebelum menekan Kirim, supaya tidak salah kirim.
- **US30.** Sebagai Calon Pemilik Usaha, saya ingin menekan Batal tanpa ada pesan terkirim dan tetap bisa mengunduh laporan, supaya hasilnya tidak hilang.
- **US31.** Sebagai Calon Pemilik Usaha, saya ingin klik ganda hanya mengirim satu pesan, supaya penerima tidak terganggu.
- **US32.** Sebagai Calon Pemilik Usaha, saya ingin tahu bila status pengiriman belum pasti, supaya bisa memutuskan sendiri.
- **US33.** Sebagai Penerima Laporan, saya ingin membuka laporan lewat tautan tanpa login, supaya mudah membacanya.
- **US34.** Sebagai Penerima Laporan, saya ingin nomor saya dihapus setelah pengiriman, supaya privasi saya terjaga.

### Pemakaian umum

- **US35.** Sebagai tamu, saya ingin memakai semua fitur tanpa login, supaya bisa langsung mencoba.
- **US36.** Sebagai juri, saya ingin masuk dengan akun demo, supaya punya kuota lebih longgar.
- **US37.** Sebagai Calon Pemilik Usaha, saya ingin membuka lagi analisis sebelumnya di browser yang sama, supaya tidak mengulang dari awal.
- **US38.** Sebagai Calon Pemilik Usaha, saya ingin analisis tetap berlanjut setelah halaman dimuat ulang atau koneksi terputus, supaya pekerjaan tidak hilang.
- **US39.** Sebagai Calon Pemilik Usaha, saya ingin analisis tetap selesai saat AI mati, supaya tetap mendapat hasil.
- **US40.** Sebagai tim, kami ingin jumlah analisis dan pesan dibatasi per hari, supaya kuota tidak habis.
- **US41.** Sebagai tim, kami ingin mengubah bobot, ambang, dan data manual tanpa mengubah kode, supaya kalibrasi mudah.
- **US42.** Sebagai tim, kami ingin menjalankan uji validasi dengan satu perintah, supaya hasilnya bisa dimuat di proposal.

## Keputusan implementasi

### Modul

- **ETL**: mengubah data mentah menjadi Blok, objek, Status Lahan, dan nilai Faktor. Dijalankan dari laptop dan aman diulang.
- **Inti**: rumus skor, Faktor Kompetitor, penyesuaian bobot, dan omzet. Tidak mengenal database, AI, maupun web. ETL dan backend memakai rumus yang sama.
- **Tool**: dua belas _tool_ PRD dengan satu pembungkus yang mencatat setiap panggilan ke log.
- **Agen**: urai brief, Rencana Agen, _loop_ analisis, dan tiga gerbang dengan LangGraph.
- **API**: satu-satunya pintu bagi frontend. Mengatur sesi, status, kuota, dan aliran kejadian.
- **Laporan**: PDF dengan peta yang digambar dari data sendiri.
- **Pengirim WhatsApp dan penyimpanan PDF**: masing-masing punya versi asli (Fonnte, Supabase Storage) dan versi lokal (pengirim tiruan, folder). Server tidak menyimpan file secara permanen.
- **Klien API frontend**: menggantikan data tiruan dan memeriksa setiap balasan dengan zod.

### Data

- Batas Wilayah Layanan memakai poligon 6 kecamatan dan 68 kelurahan dari OSM yang punya kode Kemendagri.
- Penduduk memakai data Dukcapil Kota Bogor Semester I 2025 per kelurahan. Sumber ini menggantikan "BPS" di PRD, Tech Spec, dan glosarium, dan nama sumbernya ditulis apa adanya di hasil.
- Belanja makanan dan minuman jadi memakai tabel BPS Kota Bogor: Rp93.298 per minggu, dikali 30/7 menjadi sekitar Rp399.800 per bulan. Label tahunnya dipastikan dulu sebelum dipakai. Bila tidak bisa dipastikan, pakai Rp348.362 per bulan (2024).
- Objek sampai 2 km di luar batas kota ikut dihitung, supaya Blok di tepi kota tidak dinilai terlalu rendah. Penduduk di luar kota tidak tersedia, dan keterbatasan ini ditulis di catatan hasil.
- Kompetitor hanya berasal dari OSM ([ADR 0005](adr/0005-kompetitor-satu-sumber-osm.md)).
- Jumlah mahasiswa, siswa, dan pekerja diisi dari angka publik beserta sumbernya. Sisanya memakai median per jenis dan ditandai estimasi. Tim bisa mengganti isinya lewat CSV.
- Data mentah dan _dump_ database turunan OSM tidak masuk ke Git.

### Alur dan kontrak

- Status sesi, endpoint, dan kejadian mengikuti Tech Spec bagian 10. Server menjadi satu-satunya acuan status.
- **Batal bersifat final.** Sesi menjadi `selesai` tanpa pengiriman, dan PDF tetap bisa diunduh. Nama dan nomor bisa diperbaiki sebelum Kirim atau Batal ditekan.
- Modal diterima berapa pun. Bila kosong, Daya Tarik Bawaan adalah sedang disertai catatan.
- Omzet dan pratinjau pesan dihitung di server, tidak lagi di browser.
- Riwayat berisi id, token, nama, dan waktu sesi yang disimpan di `localStorage`. Ini berbeda dari Tech Spec yang memakai `sessionStorage`, karena riwayat harus tetap ada setelah tab ditutup.
- Login hanya untuk satu akun demo dari _environment variable_. Tidak ada pendaftaran.
- Agen dibangun dengan mode tanpa AI lebih dulu. Gemini ditambahkan setelah alur utama berjalan.

### Penyesuaian untuk Vercel

Server bisa dimatikan saat sepi, bisa berjalan lebih dari satu, dan membatasi setiap permintaan sampai 300 detik di paket gratis. Karena itu:

- Agen tidak berjalan sebagai proses latar. Permintaan aliran kejadian (SSE) yang mengambil pekerjaan sesi dan menjalankannya sampai gerbang berikutnya.
- Hanya satu server yang boleh mengerjakan satu sesi. Haknya dicatat di database dengan batas waktu. Bila server mati, sambungan berikutnya melanjutkan dari _checkpoint_ terakhir.
- Pengiriman WhatsApp berjalan langsung di permintaan Kirim dan tidak pernah dilanjutkan otomatis.
- Semua keadaan disimpan di database, dan jumlah koneksi tiap server dibatasi.
- Paket gratis memberi 4 jam CPU aktif per bulan, dan fitur bisa terhenti sampai 30 hari bila habis. Pemakaian CPU per analisis diukur saat uji _deploy_, lalu batas 300 analisis per hari disesuaikan.

### Perubahan frontend

Gaya visual buatan tim FE dipertahankan. Yang berubah hanya:

| Bagian                            | Perubahan                                                                             |
| --------------------------------- | ------------------------------------------------------------------------------------- |
| Dashboard                         | Simulasi diganti panggilan API dan log langsung                                       |
| Kartu rencana                     | Ditambah pengatur bobot, total harus 100                                              |
| Kartu asumsi                      | Ditambah pilihan skala toko dan harga per transaksi                                   |
| Kartu aksi                        | Pratinjau dari server, status kirim asli                                              |
| Peta                              | "Monitor area" dihapus, diganti data asli, Peta Blok, kartu Blok, dan legendanya      |
| Pencarian tempat dan dialog tolak | Memakai hasil dari server                                                             |
| Halaman laporan dan sesi terbaru  | Menampilkan riwayat di browser                                                        |
| Login dan daftar                  | Login untuk akun demo. Halaman daftar disembunyikan dan tautannya dihapus             |
| Label "contoh data"               | Dihapus di dashboard setelah datanya asli. Landing page tetap memakai label contohnya |

### Lingkungan

- Database lokal memakai PostGIS. Pilihan pertama Docker Desktop, yang saat ini gagal menyala. Bila tidak bisa diperbaiki, PostGIS dan backend dijalankan di Ubuntu WSL.
- Backend dijalankan di Linux (kontainer atau WSL), karena pustaka PDF membutuhkannya. Python 3.13.
- **Frontend dan backend di-_deploy_ ke Vercel** dalam satu proyek dan satu alamat. Database dan file PDF berada di Supabase. Ini menggantikan Railway di Tech Spec bagian 1, 2, dan 16.
- Backend memakai Dockerfile biasa lewat Container Runtime Vercel, yang masih beta. Railway menjadi cadangan bila versi beta ini bermasalah.
- Semua rahasia diisi sendiri oleh tim di `.env`, tidak lewat chat atau Git.

## Keputusan pengujian

Tes hanya memeriksa perilaku yang terlihat dari luar, bukan cara kerja di dalam. Belum ada tes di repo ini, jadi belum ada contoh yang bisa diikuti.

**Titik uji utama hanya satu: API backend.** Tes menjalankan alur lewat HTTP seperti yang dilakukan frontend, dengan PostGIS sungguhan berisi kota kecil buatan, AI tiruan, dan pengirim WhatsApp tiruan. Hampir semua syarat terima PRD bisa diperiksa di sini.

| Titik uji   | Yang diperiksa                                                                                                 | Berjalan di CI |
| ----------- | -------------------------------------------------------------------------------------------------------------- | -------------- |
| API backend | F1–F5, tiga gerbang, mode tanpa AI, kuota, klik ganda, penghapusan nomor, sambung ulang log                    | Ya             |
| Rumus inti  | Batas bobot ±10 dan total 100, bentuk Faktor Kompetitor, omzet, label                                          | Ya             |
| Hasil ETL   | 68 kelurahan, total penduduk cocok dengan sumber (±1%), satu objek satu Faktor, tiga Status Lahan, nilai 0–100 | Tidak          |
| Browser     | Skenario demo PRD bagian 13, dengan AI hidup dan mati                                                          | Tidak          |

CI ditambah pemeriksaan tipe, tes, dan _build_ tanpa mengubah nama job. [CONTRIBUTING.md](../CONTRIBUTING.md) dan template PR ikut diperbarui.

## Urutan pengerjaan

Pekerjaan dibagi menjadi 15 ticket dalam lima PR. Pemilik repo yang melakukan merge. Setiap ticket bisa dicoba sendiri setelah selesai.

| No  | Ticket                                         | PR  | Menunggu ticket | Butuh dari tim                       |
| --- | ---------------------------------------------- | --- | --------------- | ------------------------------------ |
| 1   | Database lokal dan Blok Kota Bogor             | 1   | —               | —                                    |
| 2   | Skor dan Status Lahan setiap Blok              | 1   | 1               | —                                    |
| 3   | Peta Blok asli di dashboard                    | 2   | 2               | —                                    |
| 4   | Uji deploy awal ke Vercel dan Supabase         | 2   | 3               | Akun Supabase dan Vercel             |
| 5   | Brief Usaha dan pemeriksaan Titik              | 2   | 3               | —                                    |
| 6   | Persetujuan Rencana sampai skor tampil         | 2   | 5               | —                                    |
| 7   | Titik Alternatif dan catatan data tipis        | 2   | 6               | —                                    |
| 8   | Riwayat, login demo, dan kuota                 | 2   | 6               | —                                    |
| 9   | Gemini membaca brief dan menyusun rencana      | 3   | 6               | Kunci Gemini                         |
| 10  | Gemini menjalankan tool dan menulis penjelasan | 3   | 7, 9            | Kunci Gemini                         |
| 11  | Estimasi Omzet dan Persetujuan Asumsi          | 4   | 6               | —                                    |
| 12  | Laporan Lokasi PDF                             | 4   | 7, 11           | —                                    |
| 13  | Persetujuan Aksi dan pengiriman WhatsApp       | 5   | 12              | Token Fonnte dan nomor pengirim      |
| 14  | Rilis live dan skenario demo                   | 5   | 4, 8, 10, 13    | Semua akun di atas                   |
| 15  | Skrip uji validasi skor                        | 5   | 2               | Minimal 30 coffee shop terverifikasi |

- **Jalur terpanjang:** 1 → 2 → 3 → 5 → 6 → 7 → 12 → 13 → 14.
- **Ticket yang butuh akun tidak menahan sisanya.** Setelah ticket 6, estimasi omzet (11) bisa dikerjakan walaupun kunci Gemini belum ada.
- **Bila waktu kurang,** pangkas berurutan: lapisan Jenis Usaha terbaik, akun demo, lalu kedai makanan. Tiga gerbang, log, dan mode tanpa AI tidak dipangkas.

Isi dan syarat selesai setiap ticket ada di [.scratch/backend-titikmulai/issues/](../.scratch/backend-titikmulai/issues/).

## Di luar lingkup

- Akun pengguna sungguhan, pendaftaran, dan riwayat antarperangkat.
- Data keramaian, Google Places, zonasi resmi, biaya sewa, laba, dan balik modal.
- Jenis usaha selain coffee shop dan kedai makanan, serta wilayah di luar Kota Bogor.
- Perubahan desain landing page.
- Proposal, poster, video, pitch deck, survei lapangan, dan verifikasi sampel uji validasi.
- README lengkap 9 bagian. Plan ini hanya menyediakan cara menjalankan proyek dan daftar sumber data.

## Catatan

- **Faktor Kompetitor perlu dipantau.** Tech Spec bagian 18 menunjukkan kawasan kafe yang padat bisa mendapat nilai lebih rendah daripada Blok kosong. Rumus PRD tetap dipakai, dan hasilnya diperiksa setelah ETL selesai sebelum ada parameter yang diubah.
- **Nilai awal** untuk skala toko, porsi pembeli, dan porsi belanja mengikuti Tech Spec dan disimpan sebagai parameter.
- **Sampel uji validasi** minimal 30 coffee shop mapan. Tanpa sampel ini skrip tetap tersedia, tetapi hasilnya belum bisa diklaim.
