# PRD — TitikMulai

|                               |                                                                                                                                                                         |
| ----------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Versi                         | 1.2 · 22 Desember 2026                                                                                                                                                  |
| Lomba                         | Tech League 2026, cabang Software Development (GDG on Campus IPB)                                                                                                       |
| Tenggat aplikasi ter-_deploy_ | 4 Januari 2027                                                                                                                                                          |
| Tenggat pengumpulan           | 6 Januari 2027, 23.59 WIB (kode dibekukan sejak itu)                                                                                                                    |
| Glosarium                     | [CONTEXT.md](../CONTEXT.md). Istilah bercetak tebal di dokumen ini mengikuti glosarium tersebut                                                                         |
| Keputusan arsitektur          | [docs/adr/](adr/). ADR 0003 diganti ADR baru tentang kompetitor satu sumber OSM (R1)                                                                                    |
| Catatan brainstorming awal    | [Konsep AI Analisis Lokasi Usaha Bogor](Konsep%20AI%20Analisis%20Lokasi%20Usaha%20Bogor%20-%20TitikMulai.md). Bila isinya bertentangan dengan PRD ini, PRD yang berlaku |

---

## 1. Ringkasan

TitikMulai adalah aplikasi web _location intelligence_ dengan agen AI. Aplikasi ini membantu **Calon Pemilik Usaha** F&B kecil di Kota Bogor menilai seberapa cocok jenis usahanya dengan lingkungan ekonomi sebuah **Titik**.

Pengguna menulis **Brief Usaha** dalam bahasa sehari-hari dan memilih titik di peta. Agen menyusun **Rencana Agen**, menjalankan analisis lewat _tool_, lalu menghasilkan:

- **Skor Kecocokan Lokasi** (0–100) yang dirinci per **Faktor**
- tiga **Titik Alternatif**
- **Peta Blok** yang menandai **Status Lahan** dan Jenis Usaha yang paling cocok di tiap **Blok** (R5)
- **Estimasi Omzet**
- **Laporan Lokasi** yang dapat dikirim ke **Penerima Laporan**

Tiga **Gerbang Persetujuan** menjaga keputusan penting tetap di tangan pengguna.

TitikMulai **tidak** memprediksi peluang usaha berhasil. Skornya bersifat relatif terhadap titik lain di Kota Bogor ([ADR 0001](adr/0001-skor-relatif-bukan-persentase-keberhasilan.md)).

## 2. Masalah

- Salah memilih lokasi termasuk penyebab umum UMKM gulung tikar ([UKM Indonesia](https://ukmindonesia.id/baca-deskripsi-posts/faktor-penyebab-gagalnya-bisnis-dan-tidak-optimalnya-pertumbuhan-usaha)).
- Pasar coffee shop di Indonesia mulai jenuh ([Kontan](https://industri.kontan.co.id/news/gerai-coffee-shop-di-indonesia-makin-menjamur-bisnis-kopi-mulai-jenuh)), sehingga lokasi semakin menentukan.
- Tingkat pengangguran Kota Bogor 7,95% mendorong banyak orang membuka usaha sendiri ([Databoks](https://databoks.katadata.co.id/ketenagakerjaan/statistik/e5b8028ac1084d0/persentase-pengangguran-2025-di-kota-bogor-7-95)). Kebanyakan dari mereka memilih lokasi berdasarkan perasaan.
- Solusi yang sudah ada, seperti [Telkomsel SiteSense](https://www.telkomsel.com/enterprise/product-list-business-application-and-solution/sitesense), dibuat untuk korporasi: mahal dan memakai bahasa teknis. Belum ada alat yang terjangkau dan berbahasa awam untuk usaha mikro.

## 3. Pelanggan utama

**Calon Pemilik Usaha**: perorangan atau kelompok yang akan membuka coffee shop atau kedai makanan mikro/kecil di Kota Bogor, dengan modal < Rp 1 juta sampai > 100 juta. Mereka biasanya belum punya akses ke data demografi atau konsultan lokasi, dan sering memutuskan bersama mitra usaha atau keluarga yang ikut memodali.

Persona demo: _Rina, 24 tahun, lulusan baru. Modalnya Rp150 juta untuk membuka coffee shop dengan target mahasiswa. Ia sudah punya satu titik incaran di jalan utama dan ingin tahu apakah titik itu cocok, atau ada titik yang lebih baik di dekatnya._

## 4. Tujuan dan ukuran keberhasilan

| Tujuan                        | Ukuran                                                                                                                                                                                                                                                                                      |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Skor masuk akal               | Uji validasi (bagian 9.3): pada data uji yang tidak dipakai untuk kalibrasi, skor sel tempat coffee shop mapan berada lebih tinggi daripada sel pembanding, dengan AUC > 0,5 dan batas bawah selang kepercayaan 95% > 0,5. Hasil agregat, termasuk bila lemah, dicantumkan di proposal (R2) |
| Data konsisten                | Semua data kompetitor (faktor skor, Titik Alternatif, model Huff, uji validasi) berasal dari satu sumber yang sama, yaitu OSM yang disimpan di database sendiri (R1)                                                                                                                        |
| Mudah dipakai orang awam      | Pengguna baru menyelesaikan alur dari brief sampai laporan terkirim dalam ≤ 5 menit tanpa bantuan                                                                                                                                                                                           |
| Agen benar-benar merencanakan | Dua Brief Usaha yang berbeda untuk titik yang sama menghasilkan Rencana Agen yang berbeda (bobot, radius, atau filter), dan perbedaannya terlihat di layar                                                                                                                                  |
| Stabil saat dinilai           | Alur skenario demo berhasil 5 kali berturut-turut di URL _deployment_, termasuk saat LLM dimatikan (rencana bawaan)                                                                                                                                                                         |
| Transparan                    | Setiap angka di layar dapat ditelusuri ke _tool_ dan sumber datanya lewat log _tool call_                                                                                                                                                                                                   |

## 5. Ruang lingkup

### Termasuk

- **Wilayah Layanan:** Kota Bogor (6 kecamatan, 68 kelurahan).
- **Jenis Usaha:** coffee shop (jalur demo utama, digarap paling dalam) dan kedai makanan.
- Lima fitur utama di bagian 6.
- **Peta Blok** (Status Lahan dan Jenis Usaha terbaik per Blok) sebagai bagian F3 (R5).
- Mode tamu tanpa login, ditambah akun demo yang dicantumkan di README.

### Tidak termasuk (masuk roadmap)

- Laundry dan jenis usaha non-F&B lain.
- Kabupaten Bogor, termasuk kawasan IPB Dramaga.
- Biaya sewa dalam bentuk apa pun, serta laba dan balik modal ([ADR 0004](adr/0004-tanpa-biaya-sewa-dan-balik-modal.md)).
- Draf NIB/KUR dan integrasi dengan sistem pemerintah atau bank.
- Data keramaian per jam secara _real-time_.
- Klaim "persentase keberhasilan" atau peluang sukses.
- Google Places dan sumber kompetitor selain OSM (R1).
- Zonasi tata ruang resmi (RDTR) dan pengecekan izin. Status Lahan hanya berbasis data peta (R5).

## 6. Fitur dan _user story_

### F1. Brief Usaha

_Sebagai Calon Pemilik Usaha, saya ingin menjelaskan rencana usaha dengan bahasa sehari-hari, supaya saya tidak perlu memahami istilah analisis._

- Pengguna mengetik brief (contoh: "buka coffee shop, modal 150 juta, target mahasiswa") lalu memilih Titik lewat klik peta atau pencarian alamat.
- Agen mengurai brief menjadi Jenis Usaha, modal, target pembeli, dan preferensi lain. Kalau ada informasi wajib yang kurang atau ambigu (misalnya jenis usaha tidak didukung), agen bertanya balik sebelum melanjutkan. Modal tidak wajib: bila kosong, agen memakai **Daya Tarik Bawaan** "sedang" dan memberi catatan (R4).
- Titik di luar Wilayah Layanan ditolak dengan pesan yang jelas dan tombol "Pindah ke titik terdekat di Kota Bogor".
- Titik dengan Status Lahan "Tidak layak" (misalnya di atas sungai atau makam) ditolak dengan alasannya dan tombol "Pindah ke titik layak terdekat" (R5).

**Diterima bila:** brief tanpa jenis usaha memicu pertanyaan balik. Brief "laundry" dijawab "belum didukung". Klik di Dramaga ditolak dengan tawaran titik terdekat. Klik di badan sungai ditolak dengan tawaran titik layak terdekat.

### F2. Rencana Agen dan Persetujuan Rencana

_Sebagai Calon Pemilik Usaha, saya ingin melihat dan menyetujui cara agen akan menilai lokasi saya, supaya analisisnya sesuai tujuan saya._

- Agen menyusun Rencana Agen: urutan langkah, bobot Faktor yang sudah disesuaikan dengan brief, radius analisis, dan filter. Setiap penyesuaian disertai alasan satu kalimat, misalnya: "Target mahasiswa → bobot pusat aktivitas 30% → 38%."
- Rencana ditampilkan sebagai satu kartu dengan tombol **Jalankan** dan **Ubah**. Pengguna bisa menggeser bobot dan radius. Agen tidak menjalankan analisis sebelum pengguna menekan Jalankan.

**Diterima bila:** brief "target mahasiswa" dan "target keluarga, buka malam" pada titik yang sama menghasilkan bobot yang berbeda. Tanpa klik Jalankan, tidak ada _tool_ analisis yang dipanggil.

### F3. Analisis Titik, Titik Alternatif, dan Peta Blok

_Sebagai Calon Pemilik Usaha, saya ingin tahu seberapa cocok usaha saya di titik incaran dan apakah ada titik yang lebih baik di dekatnya._

- Agen memanggil _tool_ sesuai rencana dan menampilkan **log _tool call_** langsung di layar.
- Hasil yang ditampilkan:
  - Skor Kecocokan Lokasi dalam format "**62/100 · Cocok**"
  - **Peringkat Kota** ("lebih cocok dari 71% titik lain di Kota Bogor untuk coffee shop")
  - rincian per Faktor beserta sumber datanya
  - lapisan peta untuk kompetitor dan pusat aktivitas
- Agen menilai semua sel grid dalam radius pencarian (bawaan 2 km) dan menyorot tiga Titik Alternatif dengan skor tertinggi, masing-masing dengan alasan singkat. Titik Alternatif hanya berasal dari Blok berstatus "Layak" atau "Layak bersyarat" (yang kedua diberi catatan) (R5).
- **Peta Blok (R5):** kota dibagi menjadi **Blok** (sel grid 250 m, diberi kode seperti "C14"). Peta Blok punya dua lapisan:
  - **Status Lahan**: Layak, Layak bersyarat, atau Tidak layak, disertai penyebabnya (sungai, makam, rel, bangunan tua, dan seterusnya).
  - **Jenis Usaha terbaik**: warna Blok menunjukkan jenis usaha dengan skor tertinggi di Blok itu (coffee shop atau kedai makanan). Bila selisih skor < 5 poin, ditandai "setara".
  - Klik Blok menampilkan kartu ringkas, misalnya: "Blok C14 · Layak · cocok untuk coffee shop (74) dibanding kedai makanan (58) · ada bangunan tua, cek izin dan renovasi".
- Data perkiraan diberi label "estimasi". Potensi berkembang dan pola keramaian ditampilkan sebagai catatan kualitatif, bukan Faktor skor.
- Agen bersifat adaptif. Kalau data di sekitar titik terlalu sedikit (misalnya kompetitor tidak ditemukan karena OSM kurang lengkap), agen memperluas pencarian atau memberi catatan keterbatasan.

**Diterima bila:** setiap angka di panel hasil punya baris log _tool call_ yang sesuai. Ketiga Titik Alternatif berada di dalam Wilayah Layanan dan skornya lebih tinggi daripada titik awal, atau agen menyatakan "titik Anda sudah yang terbaik di radius ini". Tidak ada Blok berstatus "Tidak layak" yang muncul sebagai Titik Alternatif. Peta Blok menampilkan minimal satu Blok tiap status.

### F4. Estimasi Omzet dan Persetujuan Asumsi

_Sebagai Calon Pemilik Usaha, saya ingin perkiraan omzet yang asumsinya bisa saya periksa, supaya saya tidak tertipu angka._

- Agen menghitung rentang omzet bulanan (pesimis, moderat, optimis) dengan model Huff (bagian 9.2).
- Sebelum hasil dikunci, agen berhenti di **Persetujuan Asumsi** dan menampilkan asumsinya: belanja per orang per bulan untuk kategori ini, porsi Populasi Siang yang menjadi pembeli, tingkat daya tarik toko (kecil, sedang, besar), dan harga rata-rata per transaksi (hanya untuk menerjemahkan omzet menjadi "≈ X transaksi/hari").
- Tingkat daya tarik toko terisi otomatis dari **modal** di Brief Usaha (**Daya Tarik Bawaan**, bagian 9.2), disertai alasan satu kalimat, misalnya "Modal Rp150 juta → toko sedang". Pengguna bisa mengubahnya (R4).
- Pengguna bisa mengubah asumsi, dan rentang omzet langsung dihitung ulang. Setelah disetujui, hasilnya terkunci dan masuk ke Laporan Lokasi.

**Diterima bila:** mengubah asumsi mengubah rentang omzet. Modal Rp30 juta dan Rp300 juta untuk titik dan brief yang sama menghasilkan Daya Tarik Bawaan berbeda dan rentang omzet berbeda. Laporan tidak bisa dibuat sebelum asumsi disetujui.

### F5. Laporan Lokasi dan Persetujuan Aksi

_Sebagai Calon Pemilik Usaha, saya ingin membagikan hasil analisis ke mitra usaha saya, supaya kami bisa memutuskan bersama._

- Agen membuat Laporan Lokasi (PDF) berisi skor dan Faktor, peta (termasuk Status Lahan Blok titik dan Titik Alternatif), Titik Alternatif, Estimasi Omzet beserta asumsinya, checklist survei lapangan, dan daftar sumber data.
- Pengguna mengisi Penerima Laporan (nama dan nomor WhatsApp). Agen menampilkan pratinjau pesan, nama penerima, dan lampiran, lalu berhenti di **Persetujuan Aksi** dengan tombol **Kirim** dan **Batal**.
- Setelah Kirim ditekan, _webhook_ WhatsApp mengirim pesan beserta tautan laporan, dan statusnya tampil di log. Laporan juga bisa diunduh tanpa dikirim.

**Diterima bila:** tidak ada pesan yang terkirim tanpa klik Kirim. Pada demo, pesan benar-benar diterima di nomor anggota tim yang berperan sebagai "mitra usaha".

## 7. Alur agen

```text
Brief Usaha + Titik
   │
   ▼
[cek Wilayah Layanan & Status Lahan] ──di luar / tidak layak──▶ tolak + tawarkan titik terdekat
   │
   ▼
Agen susun Rencana Agen  (LLM: urai brief, sesuaikan bobot/radius/filter)
   │
   ▼
◆ Persetujuan Rencana  (Jalankan / Ubah)
   │
   ▼
Agen jalankan tool: penduduk → pusat aktivitas & populasi siang → kompetitor
                    → akses → klasifikasi blok → hitung skor → cari titik alternatif
   │
   ▼
Agen hitung Estimasi Omzet  (daya tarik bawaan dari modal)
   │
   ▼
◆ Persetujuan Asumsi  (setujui / ubah asumsi)
   │
   ▼
Agen buat Laporan Lokasi
   │
   ▼
◆ Persetujuan Aksi  (Kirim ke Penerima Laporan / Batal)
   │
   ▼
Webhook WhatsApp
```

Prinsip pembagian peran:

- **LLM** hanya mengurai brief, menyusun dan menyesuaikan rencana, memilih _tool_ berikutnya, dan menulis penjelasan.
- **Semua angka** (skor, peringkat, omzet, Status Lahan, Jenis Usaha terbaik) dihitung oleh kode dan database, tidak pernah dikarang LLM.
- Penyesuaian bobot dari LLM divalidasi kode: setiap bobot hanya boleh bergeser maksimal ±10 poin dari bobot dasar, total bobot harus 100%, dan radius harus 500 m–2 km. Usulan yang melanggar akan dipangkas, dan pemangkasannya ditampilkan.
- Daya Tarik Bawaan ditentukan oleh aturan tetap di kode dari modal (bagian 9.2). LLM hanya mengurai angka modal dari brief (R4).
- Semua aksi yang keluar sistem harus melewati Persetujuan Aksi.

## 8. _Tool_ agen

| _Tool_                  | Fungsi                                                                                                                                                                          | Gerbang                            |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------- |
| `geocode_titik`         | Ubah alamat atau klik peta menjadi koordinat                                                                                                                                    | —                                  |
| `cek_wilayah_layanan`   | Pastikan Titik berada di dalam Kota Bogor dan bukan Blok "Tidak layak", atau cari titik layak terdekat di dalamnya (R5)                                                         | —                                  |
| `query_penduduk`        | Hitung Penduduk dalam radius dari data Dukcapil per kelurahan yang dibagi ke grid                                                                                               | —                                  |
| `cari_pusat_aktivitas`  | Ambil kampus, sekolah, dan kantor di sekitar Titik (OSM) beserta Populasi Siang-nya (mahasiswa, siswa, pekerja). Menggantikan `query_populasi_siang` yang digabung ke sini (R3) | —                                  |
| `cari_kompetitor`       | Ambil usaha sejenis dari database OSM milik sendiri. Tidak ada panggilan ke sumber lain (R1)                                                                                    | —                                  |
| `hitung_akses`          | Jarak ke jalan utama dan halte/stasiun                                                                                                                                          | —                                  |
| `klasifikasi_blok`      | Beri Status Lahan tiap Blok dan tentukan Jenis Usaha terbaik per Blok (R5)                                                                                                      | —                                  |
| `hitung_skor`           | Hitung skor berbobot, label, dan Peringkat Kota. Blok "Tidak layak" tidak dinilai                                                                                               | —                                  |
| `cari_titik_alternatif` | Nilai sel grid layak dalam radius pencarian dan ambil 3 teratas                                                                                                                 | —                                  |
| `estimasi_omzet`        | Jalankan model Huff dengan asumsi yang berlaku                                                                                                                                  | Persetujuan Asumsi sebelum dikunci |
| `buat_laporan_pdf`      | Tulis berkas Laporan Lokasi                                                                                                                                                     | —                                  |
| `kirim_whatsapp`        | Kirim pesan dan tautan laporan ke Penerima Laporan                                                                                                                              | Persetujuan Aksi                   |

Persetujuan Rencana terjadi sebelum _tool_ analisis pertama dipanggil.

## 9. Metode

### 9.1 Skor Kecocokan Lokasi

1. Kota Bogor dibagi menjadi grid sel 250 m. Setiap sel adalah satu **Blok**.
2. Setiap sel diberi **Status Lahan** (bagian 9.4). Sel "Tidak layak" tidak dinilai dan tidak ikut sebagai dasar persentil (R5).
3. Setiap Faktor di setiap sel yang dinilai diubah menjadi persentil 0–100 dibanding seluruh sel yang dinilai di kota. Untuk Faktor yang "makin besar makin buruk", persentilnya dibalik. Faktor Kompetitor memakai bentuk khusus (di bawah) (R2).
4. Skor = Σ wₖ · persentilₖ, dengan Σ wₖ = 1.
5. **Peringkat Kota** dihitung dari urutan skor akhir sel ini terhadap semua sel yang dinilai untuk Jenis Usaha yang sama. Angka ini bukan rata-rata persentil Faktor.
6. Label: 90–100 _Sangat cocok_, 60–89 _Cocok_, 40–59 _Cocok dengan catatan_, 0–39 _Kurang cocok_.

**Aturan satu objek, satu Faktor (R3).** Setiap objek peta atau angka statistik hanya dihitung di satu Faktor, supaya tidak ada pengaruh yang terhitung dua kali:

| Faktor                                         | Coffee shop | Kedai makanan | Arah                            | Objek yang dihitung (hanya di Faktor ini)                                     |
| ---------------------------------------------- | ----------- | ------------- | ------------------------------- | ----------------------------------------------------------------------------- |
| Pusat aktivitas, diukur sebagai Populasi Siang | 30%         | 20%           | makin banyak makin baik         | kampus (jumlah mahasiswa), sekolah (jumlah siswa), kantor (perkiraan pekerja) |
| Kompetitor sejenis                             | 20%         | 20%           | bentuk lonceng (lihat di bawah) | usaha sejenis dari OSM, termasuk kafe premium                                 |
| Penduduk dalam radius 1 km                     | 15%         | 25%           | makin banyak makin baik         | penduduk tetap (Dukcapil)                                                     |
| Indikator daya beli                            | 15%         | 10%           | makin tinggi makin baik         | bank, ATM, dan minimarket modern                                              |
| Akses jalan utama dan transportasi umum        | 12%         | 15%           | makin dekat makin baik          | jalan utama, halte, stasiun                                                   |
| Magnet pengunjung luar kota                    | 8%          | 10%           | makin dekat makin baik          | wisata, hotel, mal, pasar                                                     |

Perubahan dari v1.1 (R3): stasiun hanya di Akses. Mal hanya di Magnet. Kafe premium hanya di Kompetitor. Populasi Siang kini menjadi ukuran Pusat aktivitas, bukan Faktor tersendiri, sehingga kampus, sekolah, dan kantor tidak dihitung dua kali. Pasar dipindah ke Magnet. Penduduk tetap (Dukcapil) dan Populasi Siang tetap berbeda sumbernya. Sedikit tumpang tindih mahasiswa kos tetap mungkin dan dicatat sebagai keterbatasan.

**Bentuk Faktor Kompetitor (R2).** Kepadatan = jumlah kompetitor sejenis dalam radius 500 m, dibobot jarak. Persentil kepadatan _p_ dihitung hanya di antara sel yang punya kompetitor, lalu diubah menjadi skor Faktor _f(p)_:

- sel tanpa kompetitor: 40 (tidak ada bukti permintaan, tetapi tidak dihukum berat)
- naik linear dari 40 sampai 100 di _p_ = P1 (kluster yang menandakan pasar sudah terbukti)
- datar 100 sampai _p_ = P2
- turun linear ke 20 di _p_ = 100 (jenuh)

Sel tanpa kompetitor tidak ikut dalam persentil ini (keputusan 26 Desember 2026). Di Kota Bogor sekitar 60% sel tidak punya coffee shop dalam 500 m. Bila sel itu ikut dihitung, hampir semua sel yang punya coffee shop langsung dianggap jenuh.

Nilai awal P1 = 60 dan P2 = 80 adalah hipotesis. Keduanya dikalibrasi lewat uji validasi (bagian 9.3), dan hipotesis pembanding "makin padat makin buruk" diuji di data yang sama. Efek persaingan pada omzet ditangani terpisah oleh model Huff (bagian 9.2). Faktor ini hanya menangkap kluster dan kejenuhan di tingkat skor.

"Sejenis" didefinisikan dari tag OSM. Coffee shop: `amenity=cafe` dan `shop=coffee`. Kedai makanan: `amenity=restaurant`, `fast_food`, `food_court`.

Bobot dasar berikut adalah asumsi awal tim yang akan dikalibrasi lewat uji validasi. Agen boleh menggesernya ±10 poin sesuai brief.

### 9.2 Estimasi Omzet (model Huff)

Peluang orang di sel _i_ memilih toko _j_:

```text
P_ij = (A_j / d_ij^λ) / (Σ_k (A_k / d_ik^λ) + n / 250^λ)
```

- **n**: jumlah pesaing tak tercatat, yaitu usaha sejenis yang dianggap selalu ada 250 m dari setiap pembeli walaupun tidak ada di OSM (keputusan 26 Desember 2026). Nilai awalnya 5 untuk coffee shop dan 20 untuk kedai makanan. Keduanya asumsi yang perlu diperiksa lewat survei transaksi harian. Tanpa suku ini, toko di tempat sepi mendapat semua pembeli di sekitarnya, sehingga lokasi berskor rendah justru beromzet lebih tinggi.

- **A**: daya tarik toko. Untuk toko pengguna, nilainya mengikuti **Daya Tarik Bawaan** dari modal, dan bisa diubah pengguna di Persetujuan Asumsi. Untuk kompetitor, nilai bawaannya seragam (bisa disesuaikan bila data rating tersedia).
- **d**: jarak antarsel. **λ**: sensitivitas jarak.
- **Calon pembeli per sel** = Penduduk + (Populasi Siang × porsi yang menjadi pembeli).
- **Omzet bulanan** = Σᵢ Pᵢⱼ × calon pembeliᵢ × belanja per orang per bulan untuk kategori ini.
- Belanja per orang diambil dari data BPS pengeluaran per kapita untuk makanan dan minuman jadi, dikalikan porsi kategori (asumsi yang bisa diubah).
- Skenario pesimis, moderat, dan optimis dibuat dengan memvariasikan λ dan porsi belanja.

**Peran modal (Daya Tarik Bawaan) (R4).** Modal dari Brief Usaha menentukan skala toko, yaitu nilai awal A untuk toko pengguna, lewat aturan tetap di kode:

| Jenis Usaha   | Kecil (kios/gerobak) | Sedang        | Besar        |
| ------------- | -------------------- | ------------- | ------------ |
| Coffee shop   | modal < Rp50 juta    | Rp50–200 juta | > Rp200 juta |
| Kedai makanan | modal < Rp30 juta    | Rp30–150 juta | > Rp150 juta |

- Ambang di atas adalah asumsi awal. Tim memeriksanya lewat survei harga sekitar 10 gerai sebelum dikunci.
- Modal hanya menentukan skala. Modal tidak dipakai untuk menghitung laba atau balik modal ([ADR 0004](adr/0004-tanpa-biaya-sewa-dan-balik-modal.md)).
- Modal tidak mengubah Skor Kecocokan Lokasi. Skor menilai lokasi, bukan kemampuan modal.
- Bila modal tidak disebut, Daya Tarik Bawaan = sedang dan ditampilkan dengan catatan.

### 9.3 Uji validasi (diperkuat, R2)

Tujuan: memeriksa bahwa skor lebih tinggi di tempat usaha serupa yang sudah mapan, dibanding tempat lain, tanpa klaim sebab-akibat.

1. **Sumber data tunggal.** Seluruh data kompetitor dan penentuan sampel memakai OSM yang disimpan, yaitu sumber yang sama dengan Faktor dan model Huff. Google dan ulasan Google tidak dipakai di mana pun (R1).
2. **Label "mapan".** Sampel dipilih dari coffee shop di OSM yang diverifikasi tim lewat survei atau media sosial: buka ≥ 2 tahun dan ramai. Jumlah minimal N = 30. Hanya hasil agregat yang dicatat.
3. **Kontrol pembanding.** Sel tanpa coffee shop, dicocokkan per kecamatan, minimal 5 kali jumlah sampel.
4. **Cegah kebocoran.** Untuk tiap coffee shop yang diuji, toko itu sendiri dikeluarkan dari hitungan kompetitor selnya (_leave-one-out_), supaya Faktor Kompetitor tidak menilai dirinya sendiri.
5. **Pemisahan data.** Sampel dibagi dua: sekitar 70% untuk kalibrasi bentuk Faktor Kompetitor (P1, P2, dan perbandingan dengan hipotesis monoton) dan bobot dasar, 30% untuk uji akhir yang tidak disentuh saat kalibrasi.
6. **Metrik (data uji).** AUC skor mapan vs kontrol, selisih median persentil skor, dan selang kepercayaan 95% lewat _bootstrap_. Disajikan sebagai grafik di proposal.
7. **Uji pendukung.** _Ablation_ (skor tanpa masing-masing Faktor) untuk melihat Faktor mana yang berkontribusi, dan uji kepekaan bobot ±10 poin.
8. **Pelaporan jujur.** Hasil lemah atau negatif dilaporkan apa adanya beserta keterbatasannya: bias penyintas (toko yang bertahan), kelengkapan OSM, dan bukti ini hanya bersifat kecocokan, bukan sebab-akibat. Klaim produk tetap "skor relatif" ([ADR 0001](adr/0001-skor-relatif-bukan-persentase-keberhasilan.md)).

### 9.4 Status Lahan dan rekomendasi Jenis Usaha per Blok (R5)

Setiap Blok diklasifikasikan dari tutupan lahan OSM (sungai, badan air, bantaran, makam, jalur rel, taman atau hutan kota, kawasan tertutup, bangunan bersejarah atau tua) dan hasil pendataan lapangan tim:

| Status Lahan    | Aturan awal (asumsi, bisa dikalibrasi)                                                                      | Perlakuan                                                                           |
| --------------- | ----------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| Tidak layak     | tutupan non-usaha (sungai, makam, rel, hutan kota, kawasan tertutup) ≥ 50% luas Blok                        | tidak dinilai, tidak jadi Titik Alternatif, titik ditolak di F1                     |
| Layak bersyarat | tutupan non-usaha 10–50%, atau ada bangunan tua/cagar budaya, atau permukiman padat tanpa akses jalan utama | dinilai normal, diberi catatan (cek izin, renovasi, akses). Tidak ada penalti angka |
| Layak           | selain itu                                                                                                  | dinilai normal                                                                      |

- Bangunan tua tidak dikecualikan karena sering menjadi lokasi kafe yang diminati. Ia hanya diberi catatan.
- **Jenis Usaha terbaik per Blok** = jenis dengan skor Kecocokan Lokasi tertinggi di Blok itu. Selisih < 5 poin ditandai "setara".
- Pada v1.2 hanya dua Jenis Usaha, jadi rekomendasi per Blok adalah coffee shop atau kedai makanan. Penambahan jenis usaha UMKM lain masuk roadmap (bagian 16).

## 10. Data

Semua data diambil sekali, dibersihkan, lalu disimpan di database sendiri, supaya demo tetap jalan walaupun API luar lambat atau kuotanya habis. Selama analisis berjalan tidak ada panggilan langsung ke sumber data luar (R1).

| Faktor / kebutuhan               | Sumber                                                                                                                                                                  | Sifat                        |
| -------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------- |
| Penduduk                         | Dukcapil Kota Bogor, Data Agregat Penduduk Semester I 2025 (per kelurahan), dibagi rata ke grid                                                                         | Data resmi, dibagi ke grid   |
| Pusat aktivitas (Populasi Siang) | Jumlah mahasiswa per kampus (PDDikti), siswa per sekolah (Dapodik), perkiraan pekerja per kantor (OSM, diisi tim)                                                       | Estimasi                     |
| Kompetitor                       | OpenStreetMap via Overpass API, disimpan. Kekurangan data ditambal lewat pendataan lapangan tim yang dimasukkan ke OSM, bukan dari sumber lain (R1)                     | Data terbuka (ODbL)          |
| Daya beli                        | Kepadatan bank, ATM, dan minimarket modern dari OSM                                                                                                                     | Estimasi                     |
| Akses                            | Jalan utama, halte, dan stasiun dari OSM                                                                                                                                | Data terbuka                 |
| Magnet luar kota                 | Tempat wisata, hotel, mal, dan pasar dari OSM, ditambah data kunjungan wisata BPS                                                                                       | Estimasi                     |
| Status Lahan                     | Tutupan lahan OSM (`waterway`, `natural=water`, `landuse`, `railway`, `leisure`, `historic`, `amenity=grave_yard`, tag bangunan) dilengkapi pendataan lapangan tim (R5) | Data terbuka + pendataan tim |
| Belanja per orang                | BPS pengeluaran per kapita untuk makanan dan minuman jadi                                                                                                               | Data resmi + asumsi porsi    |
| Batas Wilayah Layanan            | Batas administrasi kelurahan dari OSM, berkode Kemendagri                                                                                                               | Data resmi                   |

Kepatuhan:

- Semua sumber dicantumkan di README, proposal, dan Laporan Lokasi.
- Atribusi OSM ditampilkan di peta. Basis data turunan OSM tidak dipublikasikan mentah. Kalau dipublikasikan di repositori, lisensinya mengikuti ODbL.
- Tidak ada data pribadi pihak ketiga yang dikumpulkan. Nomor Penerima Laporan diisi oleh pengguna sendiri dan tidak disimpan setelah pesan terkirim.
- Nomor WhatsApp anggota tim yang dipakai di demo disertai persetujuan tertulis pemiliknya.

## 11. Kebutuhan non-fungsional

| Area            | Kebutuhan                                                                                                                                                                                                                    |
| --------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Akses           | Mode tamu tanpa login untuk semua fitur. Akun demo dicantumkan di README. Aplikasi aktif minimal sampai 19 Januari 2027 dan sebaiknya sampai 30 Januari 2027                                                                 |
| Kuota           | Batas jumlah analisis per pengunjung per hari (angka pastinya ditentukan saat implementasi) untuk melindungi kuota Gemini saat poster disebar (R1)                                                                           |
| Ketahanan LLM   | Ada model cadangan. Kalau semua LLM gagal, agen memakai **rencana bawaan** (bobot dasar per Jenis Usaha) yang dijalankan kode, dengan pesan "AI sedang tidak tersedia, memakai rencana standar". Semua _tool_ tetap berjalan |
| Ketahanan data  | Semua data analisis sudah ada di database sendiri, sehingga gangguan layanan data luar tidak memengaruhi analisis. Keterbatasan kelengkapan OSM ditulis di catatan hasil (R1)                                                |
| Kinerja         | Alur analisis dari Jalankan sampai hasil tampil ≤ 45 detik. Skor semua sel dan Status Lahan dihitung lebih dulu, sehingga pencarian Titik Alternatif dan Peta Blok hanya berupa kueri                                        |
| Transparansi    | Log _tool call_ (nama _tool_, masukan ringkas, hasil ringkas, durasi) selalu tampil dan ikut terekam di video                                                                                                                |
| Bahasa          | Antarmuka berbahasa Indonesia awam. Istilah teknis diberi penjelasan singkat                                                                                                                                                 |
| Stabilitas demo | Skenario demo dilatih dengan data yang sama. Video cadangan disiapkan sebelum final                                                                                                                                          |

## 12. Arsitektur dan _tech stack_

| Lapisan  | Pilihan                                                                                       |
| -------- | --------------------------------------------------------------------------------------------- |
| Frontend | Next.js (TypeScript), Tailwind CSS, MapLibre GL atau Leaflet, _deploy_ di Vercel              |
| Backend  | Python FastAPI (GeoPandas, Shapely), _deploy_ di Vercel (Container Runtime), cadangan Railway |
| Agen     | Gemini API dengan _function calling_ (Google ADK atau LangGraph), ditambah model cadangan     |
| Database | Supabase PostgreSQL + PostGIS                                                                 |
| Laporan  | WeasyPrint atau ReportLab                                                                     |
| WhatsApp | Fonnte atau WhatsApp Cloud API                                                                |

Versi setiap pustaka dicatat saat proyek dibuat, karena wajib dicantumkan di proposal dan pitch deck beserta lisensinya.

## 13. Skenario demo (video satu take, 90 detik–3 menit)

1. Buka aplikasi tanpa login. Ketik brief: _"Buka coffee shop, modal 150 juta, target mahasiswa."_
2. (Opsional, 5 detik) Klik titik di Dramaga atau di badan sungai untuk memperlihatkan penolakan dan tawaran titik terdekat.
3. Klik titik incaran di jalan utama yang kompetitornya padat.
4. Kartu Rencana Agen muncul dengan bobot pusat aktivitas yang naik karena target mahasiswa → klik **Jalankan**.
5. Log _tool call_ berjalan → skor sedang (misalnya 55/100 · Cocok dengan catatan) dengan rincian Faktor.
6. Tiga Titik Alternatif muncul di dekat kampus di Kota Bogor (misalnya sekitar Universitas Pakuan atau IPB Baranangsiang).
7. (±10 detik) Buka **Peta Blok**: perlihatkan Blok sungai atau makam berstatus Tidak layak dan satu Blok dengan rekomendasi "cocok untuk coffee shop / kedai makanan" (R5).
8. Persetujuan Asumsi: tunjukkan daya tarik bawaan "sedang" dari modal Rp150 juta, ubah porsi belanja → rentang omzet berubah → **Setujui** (R4).
9. Laporan Lokasi dibuat → isi Penerima Laporan "Budi (mitra usaha)" → pratinjau → **Kirim**.
10. Perlihatkan pesan masuk di WhatsApp nomor anggota tim.

## 14. Pemetaan ke kriteria penilaian

| Kriteria preliminary (bobot)              | Dipenuhi oleh                                                                                                                                                        |
| ----------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Agen AI & kolaborasi manusia (25%)        | F2 Rencana Agen yang berubah sesuai brief, 12 _tool_, tiga Gerbang Persetujuan, log _tool call_, aksi eksternal WhatsApp                                             |
| Fungsionalitas & kualitas teknis (20%)    | Alur F1–F5 dari awal sampai akhir, Peta Blok, README 9 bagian, rencana bawaan saat LLM gagal                                                                         |
| Identifikasi masalah & nilai solusi (20%) | Satu pelanggan utama, data masalah (bagian 2), pembeda dari solusi korporasi                                                                                         |
| Arsitektur & rekayasa teknis (15%)        | LLM hanya sebagai perencana, semua angka dari kode, validasi bobot, PostGIS, grid yang dihitung lebih dulu, sumber kompetitor tunggal, aturan satu objek satu Faktor |
| UI/UX & poster (10%)                      | Bahasa awam, skor + label + Peringkat Kota, peta berlapis dan Peta Blok                                                                                              |
| Potensi dampak & keberlanjutan (10%)      | Ukuran keberhasilan (bagian 4), roadmap (bagian 16)                                                                                                                  |

| Kriteria final (bobot)                | Dipenuhi oleh                                                                                                      |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| Live demo & eksekusi agen (30%)       | Skenario bagian 13 yang sudah dilatih, data tersimpan di database sendiri                                          |
| Penguasaan teknis & tanya jawab (25%) | Setiap anggota memegang satu modul (bagian 15) dan memahami seluruh alur, termasuk desain uji validasi             |
| Fungsionalitas & stabilitas (20%)     | Rencana bawaan, tanpa ketergantungan API data luar saat analisis, penolakan titik di luar wilayah atau tidak layak |
| Presentasi & pitch deck (15%)         | Daftar _library_ + lisensi, deklarasi alat AI                                                                      |
| UI/UX & kesiapan pengguna (10%)       | Mode tamu, alur ≤ 5 menit                                                                                          |

## 15. Jadwal dan peran (4 anggota)

| Peran            | Tanggung jawab                                                                                                                    |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| Backend & data   | ETL Dukcapil, BPS, dan OSM, pusat aktivitas dan Populasi Siang, Status Lahan, PostGIS, grid, mesin skor, model Huff, uji validasi |
| Agen AI          | Orkestrator Gemini, definisi _tool_, Rencana Agen dan validasi bobot, tiga gerbang, rencana bawaan, log _tool call_, WhatsApp     |
| Frontend & UI/UX | Peta, Peta Blok, kartu rencana, panel skor, layar persetujuan, laporan PDF, poster                                                |
| Dokumen & QA     | Proposal, README, video demo, uji alur dari awal sampai akhir, pitch deck, pendataan lapangan dan verifikasi sampel uji validasi  |

| Periode       | Target                                                                                                                                                                                                                    |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Sebelum 4 Jan | Daftarkan tim (pendaftaran reguler ditutup 4 Januari)                                                                                                                                                                     |
| 20–23 Des     | Cek kelengkapan OSM untuk coffee shop dan tutupan lahan di satu kecamatan (bandingkan dengan survei lapangan), mulai pendataan lapangan dan perbaikan OSM, ETL data, grid dan skor dasar, kerangka agen dengan 2–3 _tool_ |
| 24–28 Des     | Semua _tool_ analisis, Status Lahan dan Peta Blok, Persetujuan Rencana, panel skor di peta, Titik Alternatif, verifikasi sampel uji validasi                                                                              |
| 29 Des–1 Jan  | Estimasi Omzet dan Persetujuan Asumsi (Daya Tarik Bawaan dari modal), Laporan Lokasi, Persetujuan Aksi dan WhatsApp, rencana bawaan                                                                                       |
| 2–4 Jan       | Uji validasi (kalibrasi lalu uji akhir), perbaikan bug, batas kuota, **aplikasi ter-_deploy_ 4 Jan**                                                                                                                      |
| 5–6 Jan       | Video satu take, poster, proposal, Surat Orisinalitas, pengumpulan sebelum 6 Jan 23.59 WIB                                                                                                                                |

## 16. Roadmap pasca-lomba

- Biaya sewa (dari mitra properti), laba, dan balik modal.
- Jenis usaha lain (laundry, ritel) dan Kabupaten Bogor, lalu kota lain. Peta Blok diperluas ke rekomendasi banyak jenis UMKM per Blok.
- Zonasi tata ruang resmi (RDTR) dan pengecekan izin pada Status Lahan.
- Data keramaian per jam dari mitra telko atau sensor.
- Kalibrasi bobot dengan data usaha yang buka dan tutup dari mitra pemerintah daerah atau asosiasi UMKM.

## 17. Risiko

| Risiko / pertanyaan juri                                   | Mitigasi                                                                                                                                            |
| ---------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| "Seberapa akurat prediksinya?"                             | Skor bersifat relatif dan transparan, bukan peluang sukses. Jawab dengan uji validasi (data uji terpisah, selang kepercayaan) dan sumber per Faktor |
| "Kenapa perlu agen, bukan formulir?"                       | Tunjukkan dua brief yang menghasilkan dua rencana berbeda, perilaku adaptif saat data kurang, dan gerbang yang memberi kendali                      |
| AI mengarang angka                                         | Semua angka berasal dari _tool_. Log membuktikannya, dan rencana bawaan tetap jalan tanpa LLM                                                       |
| Data OSM kurang lengkap (satu-satunya sumber kompetitor)   | Dicek pada hari pertama. Ditambal lewat pendataan lapangan tim yang dimasukkan ke OSM. Keterbatasan ditulis di catatan hasil dan proposal (R1)      |
| Pendataan lapangan memakan waktu                           | Fokus dulu ke kecamatan dengan kampus dan jalan utama. Cakupan yang belum lengkap ditandai di catatan hasil                                         |
| Hasil uji validasi lemah                                   | Dilaporkan jujur beserta keterbatasan. Klaim produk tetap skor relatif, dan bentuk Faktor Kompetitor dibuktikan lewat perbandingan hipotesis (R2)   |
| Klasifikasi Status Lahan salah                             | Aturan awal bisa dikalibrasi, hasil diberi label "estimasi" dan catatan "cek izin dan kondisi lapangan", dan tidak ada klaim kepastian zonasi (R5)  |
| Lisensi OSM (ODbL)                                         | Atribusi di peta, basis data turunan tidak dipublikasikan mentah (bagian 10)                                                                        |
| Klik di luar Kota Bogor (Dramaga) atau di Blok tidak layak | Ditolak dengan tawaran titik terdekat                                                                                                               |
| Kuota habis karena poster viral                            | Batas analisis per pengunjung, data utama tersimpan di database sendiri                                                                             |
| Gemini gagal saat live demo                                | Model cadangan, rencana bawaan, video cadangan                                                                                                      |
| Waktu 17 hari                                              | Ruang lingkup dikunci (bagian 5). Coffee shop dikerjakan lebih dulu, kedai makanan cukup dengan bobot berbeda                                       |

## 18. Pertanyaan terbuka (diputuskan saat implementasi)

- Batas jumlah analisis per pengunjung per hari.
- Nilai λ dan porsi belanja bawaan untuk model Huff.
- Nilai awal P1 dan P2 untuk bentuk Faktor Kompetitor, dan hasil perbandingan dengan hipotesis monoton (R2).
- Ambang modal untuk Daya Tarik Bawaan setelah survei harga (R4).
- Ambang Status Lahan (50% dan 10%) setelah pengecekan lapangan (R5).
- Pembagian nama anggota ke setiap peran.
- Pilihan Google ADK atau LangGraph, dan model LLM cadangan.
