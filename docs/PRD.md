# PRD — TitikMulai

| | |
|---|---|
| Versi | 1.0 · 20 Desember 2026 |
| Lomba | Tech League 2026, cabang Software Development (GDG on Campus IPB) |
| Tenggat aplikasi ter-*deploy* | 4 Januari 2027 |
| Tenggat pengumpulan | 6 Januari 2027, 23.59 WIB (kode dibekukan sejak itu) |
| Glosarium | [CONTEXT.md](../CONTEXT.md). Istilah bercetak tebal di dokumen ini mengikuti glosarium tersebut |
| Keputusan arsitektur | [docs/adr/](adr/) |
| Catatan brainstorming awal | [Konsep AI Analisis Lokasi Usaha Bogor](Konsep%20AI%20Analisis%20Lokasi%20Usaha%20Bogor%20-%20TitikMulai.md). Bila isinya bertentangan dengan PRD ini, PRD yang berlaku |

---

## 1. Ringkasan

TitikMulai adalah aplikasi web *location intelligence* dengan agen AI. Aplikasi ini membantu **Calon Pemilik Usaha** F&B kecil di Kota Bogor menilai seberapa cocok jenis usahanya dengan lingkungan ekonomi sebuah **Titik**.

Pengguna menulis **Brief Usaha** dalam bahasa sehari-hari dan memilih titik di peta. Agen menyusun **Rencana Agen**, menjalankan analisis lewat *tool*, lalu menghasilkan:
- **Skor Kecocokan Lokasi** (0–100) yang dirinci per **Faktor**
- tiga **Titik Alternatif**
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

**Calon Pemilik Usaha**: perorangan yang akan membuka coffee shop atau kedai makanan mikro/kecil di Kota Bogor, dengan modal sekitar Rp50–300 juta. Mereka biasanya belum punya akses ke data demografi atau konsultan lokasi, dan sering memutuskan bersama mitra usaha atau keluarga yang ikut memodali.

Persona demo: *Rina, 24 tahun, lulusan baru. Modalnya Rp150 juta untuk membuka coffee shop dengan target mahasiswa. Ia sudah punya satu titik incaran di jalan utama dan ingin tahu apakah titik itu cocok, atau ada titik yang lebih baik di dekatnya.*

## 4. Tujuan dan ukuran keberhasilan

| Tujuan | Ukuran |
|---|---|
| Skor masuk akal | Uji validasi: median Skor Kecocokan Lokasi untuk coffee shop yang sudah mapan (proksi: ulasan ≥ N di Google) lebih tinggi daripada median skor sel acak di Kota Bogor. Hasilnya dicantumkan di proposal |
| Mudah dipakai orang awam | Pengguna baru menyelesaikan alur dari brief sampai laporan terkirim dalam ≤ 5 menit tanpa bantuan |
| Agen benar-benar merencanakan | Dua Brief Usaha yang berbeda untuk titik yang sama menghasilkan Rencana Agen yang berbeda (bobot, radius, atau filter), dan perbedaannya terlihat di layar |
| Stabil saat dinilai | Alur skenario demo berhasil 5 kali berturut-turut di URL *deployment*, termasuk saat LLM dimatikan (rencana bawaan) |
| Transparan | Setiap angka di layar dapat ditelusuri ke *tool* dan sumber datanya lewat log *tool call* |

## 5. Ruang lingkup

### Termasuk
- **Wilayah Layanan:** Kota Bogor (6 kecamatan, 68 kelurahan).
- **Jenis Usaha:** coffee shop (jalur demo utama, digarap paling dalam) dan kedai makanan.
- Lima fitur utama di bagian 6.
- Mode tamu tanpa login, ditambah akun demo yang dicantumkan di README.

### Tidak termasuk (masuk roadmap)
- Laundry dan jenis usaha non-F&B lain.
- Kabupaten Bogor, termasuk kawasan IPB Dramaga.
- Biaya sewa dalam bentuk apa pun, serta laba dan balik modal ([ADR 0004](adr/0004-tanpa-biaya-sewa-dan-balik-modal.md)).
- Draf NIB/KUR dan integrasi dengan sistem pemerintah atau bank.
- Data keramaian per jam secara *real-time*.
- Klaim "persentase keberhasilan" atau peluang sukses.

## 6. Fitur dan *user story*

### F1. Brief Usaha
*Sebagai Calon Pemilik Usaha, saya ingin menjelaskan rencana usaha dengan bahasa sehari-hari, supaya saya tidak perlu memahami istilah analisis.*

- Pengguna mengetik brief (contoh: "buka coffee shop, modal 150 juta, target mahasiswa") lalu memilih Titik lewat klik peta atau pencarian alamat.
- Agen mengurai brief menjadi Jenis Usaha, modal, target pembeli, dan preferensi lain. Kalau ada informasi wajib yang kurang atau ambigu (misalnya jenis usaha tidak didukung), agen bertanya balik sebelum melanjutkan.
- Titik di luar Wilayah Layanan ditolak dengan pesan yang jelas dan tombol "Pindah ke titik terdekat di Kota Bogor".

**Diterima bila:** brief tanpa jenis usaha memicu pertanyaan balik. Brief "laundry" dijawab "belum didukung". Klik di Dramaga ditolak dengan tawaran titik terdekat.

### F2. Rencana Agen dan Persetujuan Rencana
*Sebagai Calon Pemilik Usaha, saya ingin melihat dan menyetujui cara agen akan menilai lokasi saya, supaya analisisnya sesuai tujuan saya.*

- Agen menyusun Rencana Agen: urutan langkah, bobot Faktor yang sudah disesuaikan dengan brief, radius analisis, dan filter. Setiap penyesuaian disertai alasan satu kalimat, misalnya: "Target mahasiswa → bobot pusat aktivitas 30% → 38%."
- Rencana ditampilkan sebagai satu kartu dengan tombol **Jalankan** dan **Ubah**. Pengguna bisa menggeser bobot dan radius. Agen tidak menjalankan analisis sebelum pengguna menekan Jalankan.

**Diterima bila:** brief "target mahasiswa" dan "target keluarga, buka malam" pada titik yang sama menghasilkan bobot yang berbeda. Tanpa klik Jalankan, tidak ada *tool* analisis yang dipanggil.

### F3. Analisis Titik dan Titik Alternatif
*Sebagai Calon Pemilik Usaha, saya ingin tahu seberapa cocok usaha saya di titik incaran dan apakah ada titik yang lebih baik di dekatnya.*

- Agen memanggil *tool* sesuai rencana dan menampilkan **log *tool call*** langsung di layar.
- Hasil yang ditampilkan:
  - Skor Kecocokan Lokasi dalam format "**62/100 · Cocok**"
  - **Peringkat Kota** ("lebih cocok dari 71% titik lain di Kota Bogor untuk coffee shop")
  - rincian per Faktor beserta sumber datanya
  - lapisan peta untuk kompetitor dan pusat aktivitas
- Agen menilai semua sel grid dalam radius pencarian (bawaan 2 km) dan menyorot tiga Titik Alternatif dengan skor tertinggi, masing-masing dengan alasan singkat.
- Data perkiraan diberi label "estimasi". Potensi berkembang dan pola keramaian ditampilkan sebagai catatan kualitatif, bukan Faktor skor.
- Agen bersifat adaptif. Kalau data di sekitar titik terlalu sedikit (misalnya kompetitor tidak ditemukan karena OSM kurang lengkap), agen memperluas pencarian atau memberi catatan keterbatasan.

**Diterima bila:** setiap angka di panel hasil punya baris log *tool call* yang sesuai. Ketiga Titik Alternatif berada di dalam Wilayah Layanan dan skornya lebih tinggi daripada titik awal, atau agen menyatakan "titik Anda sudah yang terbaik di radius ini".

### F4. Estimasi Omzet dan Persetujuan Asumsi
*Sebagai Calon Pemilik Usaha, saya ingin perkiraan omzet yang asumsinya bisa saya periksa, supaya saya tidak tertipu angka.*

- Agen menghitung rentang omzet bulanan (pesimis, moderat, optimis) dengan model Huff (bagian 9.2).
- Sebelum hasil dikunci, agen berhenti di **Persetujuan Asumsi** dan menampilkan asumsinya: belanja per orang per bulan untuk kategori ini, porsi Populasi Siang yang menjadi pembeli, tingkat daya tarik toko (kecil, sedang, besar), dan harga rata-rata per transaksi (hanya untuk menerjemahkan omzet menjadi "≈ X transaksi/hari").
- Pengguna bisa mengubah asumsi, dan rentang omzet langsung dihitung ulang. Setelah disetujui, hasilnya terkunci dan masuk ke Laporan Lokasi.

**Diterima bila:** mengubah asumsi mengubah rentang omzet. Laporan tidak bisa dibuat sebelum asumsi disetujui.

### F5. Laporan Lokasi dan Persetujuan Aksi
*Sebagai Calon Pemilik Usaha, saya ingin membagikan hasil analisis ke mitra usaha saya, supaya kami bisa memutuskan bersama.*

- Agen membuat Laporan Lokasi (PDF) berisi skor dan Faktor, peta, Titik Alternatif, Estimasi Omzet beserta asumsinya, checklist survei lapangan, dan daftar sumber data.
- Pengguna mengisi Penerima Laporan (nama dan nomor WhatsApp). Agen menampilkan pratinjau pesan, nama penerima, dan lampiran, lalu berhenti di **Persetujuan Aksi** dengan tombol **Kirim** dan **Batal**.
- Setelah Kirim ditekan, *webhook* WhatsApp mengirim pesan beserta tautan laporan, dan statusnya tampil di log. Laporan juga bisa diunduh tanpa dikirim.

**Diterima bila:** tidak ada pesan yang terkirim tanpa klik Kirim. Pada demo, pesan benar-benar diterima di nomor anggota tim yang berperan sebagai "mitra usaha".

## 7. Alur agen

```
Brief Usaha + Titik
   │
   ▼
[cek Wilayah Layanan] ──di luar──▶ tolak + tawarkan titik terdekat
   │
   ▼
Agen susun Rencana Agen  (LLM: urai brief, sesuaikan bobot/radius/filter)
   │
   ▼
◆ Persetujuan Rencana  (Jalankan / Ubah)
   │
   ▼
Agen jalankan tool: penduduk → populasi siang → pusat aktivitas → kompetitor
                    → akses → hitung skor → cari titik alternatif
   │
   ▼
Agen hitung Estimasi Omzet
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
- **LLM** hanya mengurai brief, menyusun dan menyesuaikan rencana, memilih *tool* berikutnya, dan menulis penjelasan.
- **Semua angka** (skor, peringkat, omzet) dihitung oleh kode dan database, tidak pernah dikarang LLM.
- Penyesuaian bobot dari LLM divalidasi kode: setiap bobot hanya boleh bergeser maksimal ±10 poin dari bobot dasar, total bobot harus 100%, dan radius harus 500 m–2 km. Usulan yang melanggar akan dipangkas, dan pemangkasannya ditampilkan.
- Semua aksi yang keluar sistem harus melewati Persetujuan Aksi.

## 8. *Tool* agen

| *Tool* | Fungsi | Gerbang |
|---|---|---|
| `geocode_titik` | Ubah alamat atau klik peta menjadi koordinat | — |
| `cek_wilayah_layanan` | Pastikan Titik berada di dalam Kota Bogor, atau cari titik terdekat di dalamnya | — |
| `query_penduduk` | Hitung Penduduk dalam radius dari data BPS per kelurahan yang dibagi ke grid | — |
| `query_populasi_siang` | Perkirakan Populasi Siang (mahasiswa, siswa, pekerja) dalam radius | — |
| `cari_pusat_aktivitas` | Ambil kampus, sekolah, kantor, stasiun, dan pasar di sekitar Titik (OSM) | — |
| `cari_kompetitor` | Ambil usaha sejenis dari database OSM, dilengkapi Google Places secara langsung tanpa disimpan ([ADR 0003](adr/0003-kompetitor-dari-osm-google-places-tidak-disimpan.md)) | — |
| `hitung_akses` | Jarak ke jalan utama dan halte/stasiun | — |
| `hitung_skor` | Hitung skor berbobot, label, dan Peringkat Kota | — |
| `cari_titik_alternatif` | Nilai sel grid dalam radius pencarian dan ambil 3 teratas | — |
| `estimasi_omzet` | Jalankan model Huff dengan asumsi yang berlaku | Persetujuan Asumsi sebelum dikunci |
| `buat_laporan_pdf` | Tulis berkas Laporan Lokasi | — |
| `kirim_whatsapp` | Kirim pesan dan tautan laporan ke Penerima Laporan | Persetujuan Aksi |

Persetujuan Rencana terjadi sebelum *tool* analisis pertama dipanggil.

## 9. Metode

### 9.1 Skor Kecocokan Lokasi

1. Kota Bogor dibagi menjadi grid sel 250 m.
2. Setiap Faktor di setiap sel diubah menjadi persentil 0–100 dibanding seluruh sel di kota. Untuk Faktor yang "makin besar makin buruk", persentilnya dibalik.
3. Skor = Σ wₖ · persentilₖ, dengan Σ wₖ = 1.
4. **Peringkat Kota** dihitung dari urutan skor akhir sel ini terhadap semua sel untuk Jenis Usaha yang sama. Angka ini bukan rata-rata persentil Faktor.
5. Label: 80–100 *Sangat cocok*, 60–79 *Cocok*, 40–59 *Cocok dengan catatan*, 0–39 *Kurang cocok*.

Bobot dasar berikut adalah asumsi awal tim yang akan dikalibrasi lewat uji validasi. Agen boleh menggesernya ±10 poin sesuai brief.

| Faktor | Coffee shop | Kedai makanan | Arah |
|---|---|---|---|
| Pusat aktivitas (kampus, kantor, sekolah, stasiun) | 30% | 20% | makin banyak makin baik |
| Kepadatan kompetitor sejenis | 20% | 20% | makin padat makin buruk |
| Penduduk dalam radius 1 km | 15% | 25% | makin banyak makin baik |
| Indikator daya beli | 15% | 10% | makin tinggi makin baik |
| Akses jalan utama dan transportasi umum | 12% | 15% | makin dekat makin baik |
| Magnet pengunjung luar kota (wisata, mal, hotel) | 8% | 10% | makin dekat makin baik |

### 9.2 Estimasi Omzet (model Huff)

Peluang orang di sel *i* memilih toko *j*:

```
P_ij = (A_j / d_ij^λ) / Σ_k (A_k / d_ik^λ)
```

- **A**: daya tarik toko. Untuk toko pengguna, nilainya diambil dari asumsi kecil/sedang/besar. Untuk kompetitor, nilai bawaannya seragam (bisa disesuaikan bila data rating tersedia).
- **d**: jarak antarsel. **λ**: sensitivitas jarak.
- **Calon pembeli per sel** = Penduduk + (Populasi Siang × porsi yang menjadi pembeli).
- **Omzet bulanan** = Σᵢ Pᵢⱼ × calon pembeliᵢ × belanja per orang per bulan untuk kategori ini.
- Belanja per orang diambil dari data BPS pengeluaran per kapita untuk makanan dan minuman jadi, dikalikan porsi kategori (asumsi yang bisa diubah).
- Skenario pesimis, moderat, dan optimis dibuat dengan memvariasikan λ dan porsi belanja.

### 9.3 Uji validasi

Ambil coffee shop di Kota Bogor yang ulasannya ≥ N di Google sebagai proksi usaha yang sudah mapan. Data ini diambil sekali untuk uji saja dan tidak disimpan. Bandingkan distribusi skor sel tempat coffee shop tersebut berada dengan sel acak. Yang dicatat di proposal hanya hasil agregatnya (median, selisih, grafik).

## 10. Data

Semua data diambil sekali, dibersihkan, lalu disimpan di database sendiri (kecuali Google Places), supaya demo tetap jalan walaupun API luar lambat atau kuotanya habis.

| Faktor / kebutuhan | Sumber | Sifat |
|---|---|---|
| Penduduk | BPS: Kota Bogor Dalam Angka dan Kecamatan Dalam Angka (per kelurahan), dibagi rata ke grid | Data resmi, dibagi ke grid |
| Populasi Siang | Jumlah mahasiswa per kampus (PDDikti), siswa per sekolah (Dapodik), perkiraan pekerja per kantor (OSM, diisi tim) | Estimasi |
| Pusat aktivitas | OpenStreetMap via Overpass API | Data terbuka (ODbL) |
| Kompetitor | OSM (disimpan) + Google Places (langsung, tidak disimpan) | Data terbuka + API |
| Daya beli | Kepadatan bank, ATM, minimarket, mal, dan kafe premium dari OSM | Estimasi |
| Akses | Jalan utama, halte, dan stasiun dari OSM | Data terbuka |
| Magnet luar kota | Tempat wisata, hotel, dan mal dari OSM, ditambah data kunjungan wisata BPS | Estimasi |
| Belanja per orang | BPS pengeluaran per kapita untuk makanan dan minuman jadi | Data resmi + asumsi porsi |
| Batas Wilayah Layanan | Batas administrasi Kota Bogor (BPS/Badan Informasi Geospasial) | Data resmi |

Kepatuhan:
- Semua sumber dicantumkan di README, proposal, dan Laporan Lokasi.
- Atribusi OSM ditampilkan di peta.
- Tidak ada data pribadi pihak ketiga yang dikumpulkan. Nomor Penerima Laporan diisi oleh pengguna sendiri dan tidak disimpan setelah pesan terkirim.

## 11. Kebutuhan non-fungsional

| Area | Kebutuhan |
|---|---|
| Akses | Mode tamu tanpa login untuk semua fitur. Akun demo dicantumkan di README. Aplikasi aktif minimal sampai 19 Januari 2027 dan sebaiknya sampai 30 Januari 2027 |
| Kuota | Batas jumlah analisis per pengunjung per hari (angka pastinya ditentukan saat implementasi) untuk melindungi kuota Gemini dan Google saat poster disebar |
| Ketahanan LLM | Ada model cadangan. Kalau semua LLM gagal, agen memakai **rencana bawaan** (bobot dasar per Jenis Usaha) yang dijalankan kode, dengan pesan "AI sedang tidak tersedia, memakai rencana standar". Semua *tool* tetap berjalan |
| Ketahanan data | Kalau Google Places gagal, analisis tetap jalan dengan data OSM saja dan diberi catatan |
| Kinerja | Alur analisis dari Jalankan sampai hasil tampil ≤ 45 detik. Skor semua sel dihitung lebih dulu, sehingga pencarian Titik Alternatif hanya berupa kueri |
| Transparansi | Log *tool call* (nama *tool*, masukan ringkas, hasil ringkas, durasi) selalu tampil dan ikut terekam di video |
| Bahasa | Antarmuka berbahasa Indonesia awam. Istilah teknis diberi penjelasan singkat |
| Stabilitas demo | Skenario demo dilatih dengan data yang sama. Video cadangan disiapkan sebelum final |

## 12. Arsitektur dan *tech stack*

| Lapisan | Pilihan |
|---|---|
| Frontend | Next.js (TypeScript), Tailwind CSS, MapLibre GL atau Leaflet, *deploy* di Vercel |
| Backend | Python FastAPI (GeoPandas, Shapely), *deploy* di Cloud Run, Railway, atau Render |
| Agen | Gemini API dengan *function calling* (Google ADK atau LangGraph), ditambah model cadangan |
| Database | Supabase PostgreSQL + PostGIS |
| Laporan | WeasyPrint atau ReportLab |
| WhatsApp | Fonnte atau WhatsApp Cloud API |

Versi setiap pustaka dicatat saat proyek dibuat, karena wajib dicantumkan di proposal dan pitch deck beserta lisensinya.

## 13. Skenario demo (video satu take, 90 detik–3 menit)

1. Buka aplikasi tanpa login. Ketik brief: *"Buka coffee shop, modal 150 juta, target mahasiswa."*
2. (Opsional, 5 detik) Klik titik di Dramaga untuk memperlihatkan penolakan dan tawaran titik terdekat.
3. Klik titik incaran di jalan utama yang kompetitornya padat.
4. Kartu Rencana Agen muncul dengan bobot pusat aktivitas yang naik karena target mahasiswa → klik **Jalankan**.
5. Log *tool call* berjalan → skor sedang (misalnya 55/100 · Cocok dengan catatan) dengan rincian Faktor.
6. Tiga Titik Alternatif muncul di dekat kampus di Kota Bogor (misalnya sekitar Universitas Pakuan atau IPB Baranangsiang).
7. Persetujuan Asumsi: ubah porsi belanja → rentang omzet berubah → **Setujui**.
8. Laporan Lokasi dibuat → isi Penerima Laporan "Budi (mitra usaha)" → pratinjau → **Kirim**.
9. Perlihatkan pesan masuk di WhatsApp nomor anggota tim.

## 14. Pemetaan ke kriteria penilaian

| Kriteria preliminary (bobot) | Dipenuhi oleh |
|---|---|
| Agen AI & kolaborasi manusia (25%) | F2 Rencana Agen yang berubah sesuai brief, 12 *tool*, tiga Gerbang Persetujuan, log *tool call*, aksi eksternal WhatsApp |
| Fungsionalitas & kualitas teknis (20%) | Alur F1–F5 dari awal sampai akhir, README 9 bagian, rencana bawaan saat LLM gagal |
| Identifikasi masalah & nilai solusi (20%) | Satu pelanggan utama, data masalah (bagian 2), pembeda dari solusi korporasi |
| Arsitektur & rekayasa teknis (15%) | LLM hanya sebagai perencana, semua angka dari kode, validasi bobot, PostGIS, grid yang dihitung lebih dulu |
| UI/UX & poster (10%) | Bahasa awam, skor + label + Peringkat Kota, peta berlapis |
| Dampak & keberlanjutan (10%) | Ukuran keberhasilan (bagian 4), roadmap (bagian 16) |

| Kriteria final (bobot) | Dipenuhi oleh |
|---|---|
| Live demo & eksekusi agen (30%) | Skenario bagian 13 yang sudah dilatih, data tersimpan di database sendiri |
| Penguasaan teknis & tanya jawab (25%) | Setiap anggota memegang satu modul (bagian 15) dan memahami seluruh alur |
| Fungsionalitas & stabilitas (20%) | Rencana bawaan, *fallback* OSM, penolakan titik di luar wilayah |
| Presentasi & pitch deck (15%) | Daftar *library* + lisensi, deklarasi alat AI |
| UI/UX & kesiapan pengguna (10%) | Mode tamu, alur ≤ 5 menit |

## 15. Jadwal dan peran (4 anggota)

| Peran | Tanggung jawab |
|---|---|
| Backend & data | ETL BPS, OSM, dan Populasi Siang, PostGIS, grid, mesin skor, model Huff, uji validasi |
| Agen AI | Orkestrator Gemini, definisi *tool*, Rencana Agen dan validasi bobot, tiga gerbang, rencana bawaan, log *tool call*, WhatsApp |
| Frontend & UI/UX | Peta, kartu rencana, panel skor, layar persetujuan, laporan PDF, poster |
| Dokumen & QA | Proposal, README, video demo, uji alur dari awal sampai akhir, pitch deck |

| Periode | Target |
|---|---|
| 20–23 Des | Cek kelengkapan OSM untuk coffee shop (bandingkan dengan Google untuk satu kecamatan), ETL data, grid dan skor dasar, kerangka agen dengan 2–3 *tool* |
| 24–28 Des | Semua *tool* analisis, Persetujuan Rencana, panel skor di peta, Titik Alternatif |
| 29 Des–1 Jan | Estimasi Omzet dan Persetujuan Asumsi, Laporan Lokasi, Persetujuan Aksi dan WhatsApp, rencana bawaan |
| 2–4 Jan | Uji validasi, perbaikan bug, batas kuota, **aplikasi ter-*deploy* 4 Jan** |
| 5–6 Jan | Video satu take, poster, proposal, Surat Orisinalitas, pengumpulan sebelum 6 Jan 23.59 WIB |

## 16. Roadmap pasca-lomba

- Biaya sewa (dari mitra properti), laba, dan balik modal.
- Jenis usaha lain (laundry, ritel) dan Kabupaten Bogor, lalu kota lain.
- Data keramaian per jam dari mitra telko atau sensor.
- Kalibrasi bobot dengan data usaha yang buka dan tutup dari mitra pemerintah daerah atau asosiasi UMKM.

## 17. Risiko

| Risiko / pertanyaan juri | Mitigasi |
|---|---|
| "Seberapa akurat prediksinya?" | Skor bersifat relatif dan transparan, bukan peluang sukses. Jawab dengan uji validasi dan sumber per Faktor |
| "Kenapa perlu agen, bukan formulir?" | Tunjukkan dua brief yang menghasilkan dua rencana berbeda, perilaku adaptif saat data kurang, dan gerbang yang memberi kendali |
| AI mengarang angka | Semua angka berasal dari *tool*. Log membuktikannya, dan rencana bawaan tetap jalan tanpa LLM |
| Data OSM kurang lengkap | Dicek pada hari pertama. Google Places melengkapi secara langsung. Keterbatasan ditulis di catatan hasil |
| Klik di luar Kota Bogor (Dramaga) | Ditolak dengan tawaran titik terdekat |
| Kuota habis karena poster viral | Batas analisis per pengunjung, data utama tersimpan di database sendiri |
| Gemini gagal saat live demo | Model cadangan, rencana bawaan, video cadangan |
| Waktu 17 hari | Ruang lingkup dikunci (bagian 5). Coffee shop dikerjakan lebih dulu, kedai makanan cukup dengan bobot berbeda |

## 18. Pertanyaan terbuka (diputuskan saat implementasi)

- Nilai N untuk proksi coffee shop mapan di uji validasi.
- Batas jumlah analisis per pengunjung per hari.
- Nilai λ dan porsi belanja bawaan untuk model Huff.
- Pembagian nama anggota ke setiap peran.
- Pilihan Google ADK atau LangGraph, dan model LLM cadangan.
