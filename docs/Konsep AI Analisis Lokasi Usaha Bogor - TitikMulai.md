# Konsep AI Analisis Lokasi Usaha Bogor

Dec 20, 2026 · @Daniyal

## Ringkasan

Nama kerja produk ini **LokasiAI Bogor**, aplikasi web _location intelligence_ dengan agen AI. Produk ini membantu calon pelaku usaha F&B kecil di Kota Bogor memilih lokasi usaha berdasarkan data, bukan feeling. Nama produk masih bisa diganti.

- **Pelanggan utama:** calon pemilik usaha F&B mikro dan kecil (coffee shop, kedai makanan) di Kota Bogor dengan modal sekitar Rp50 juta sampai Rp300 juta.
- **Masalah:** salah memilih lokasi termasuk penyebab umum UMKM gulung tikar ([UKM Indonesia](https://ukmindonesia.id/baca-deskripsi-posts/faktor-penyebab-gagalnya-bisnis-dan-tidak-optimalnya-pertumbuhan-usaha)). Pasar coffee shop di Indonesia mulai jenuh ([Kontan](https://industri.kontan.co.id/news/gerai-coffee-shop-di-indonesia-makin-menjamur-bisnis-kopi-mulai-jenuh)), dan tingkat pengangguran Kota Bogor 7,95% mendorong banyak orang membuka usaha sendiri ([Databoks](https://databoks.katadata.co.id/ketenagakerjaan/statistik/e5b8028ac1084d0/persentase-pengangguran-2025-di-kota-bogor-7-95)).
- **Celah pasar:** solusi yang sudah ada, seperti [Telkomsel SiteSense](https://www.telkomsel.com/enterprise/product-list-business-application-and-solution/sitesense) dan Lokasi Intelligence, dibuat untuk korporasi. Belum ada yang terjangkau dan berbahasa awam untuk usaha kecil.
- **Keluaran utama:** Skor Kelayakan Lokasi 0 sampai 100 yang dijelaskan per faktor, rentang estimasi omzet dan balik modal, serta 3 titik alternatif yang lebih baik. Produk sengaja **tidak** menjanjikan “persentase keberhasilan”, karena tidak ada data historis usaha berhasil atau gagal per titik untuk mendukung angka itu.
- **Batas ruang lingkup:** wilayah Kota Bogor (6 kecamatan, 68 kelurahan) dan 3 jenis usaha, yaitu coffee shop, kedai makanan, dan laundry.

## Fitur utama

1. **Brief usaha ke agen.** Pengguna menulis tujuan dalam bahasa sehari-hari, misalnya “buka coffee shop, modal 150 juta, target mahasiswa”, lalu memilih titik di peta. Agen mengubahnya menjadi parameter analisis: jenis usaha, modal, target pembeli, dan radius.
2. **Analisis titik otomatis.** Agen menjalankan langkah analisis sendiri: penduduk sekitar, pusat aktivitas, kompetitor, indikator daya beli, magnet pengunjung luar kota, dan perkiraan sewa. Hasilnya berupa Skor Kelayakan Lokasi 0 sampai 100 yang dirinci per faktor di peta, lengkap dengan sumber datanya.
3. **Pencarian titik alternatif.** Agen menilai puluhan titik kandidat dalam radius 2 km dan merekomendasikan 3 titik dengan skor tertinggi, beserta alasannya.
4. **Proyeksi keuangan dengan asumsi yang bisa diubah.** Agen menghitung rentang omzet, laba, dan waktu balik modal. Pengguna memvalidasi atau mengubah asumsi seperti harga jual, sewa, dan jam buka sebelum proyeksi dikunci (_approval gate_ 1).
5. **Rencana aksi.** Agen menyusun laporan PDF kelayakan lokasi, checklist survei lapangan, draf pesan ke pemilik ruko, dan draf data untuk NIB atau pengajuan KUR. Tidak ada yang dikirim sebelum pengguna menyetujui (_approval gate_ 2).

## Alur kerja agen dan approval gate

Agen menerima satu tujuan tingkat tinggi, memecahnya menjadi sub-tugas, memanggil tool satu per satu, dan berhenti di dua gerbang persetujuan sebelum hasilnya dikunci atau dikirim keluar. Inilah yang membedakannya dari chatbot biasa, dan aspek ini berbobot 25% di penilaian preliminary.

_Diagram: Agen bekerja sendiri, tapi dua keputusan penting tetap di tangan pengguna (alur kerja agen · 6 langkah agen, 3 titik keputusan pengguna)_

Agen juga adaptif. Kalau data di sekitar titik kurang, misalnya belum ada contoh harga sewa dalam radius 1 km, agen memperluas radius atau meminta pengguna mengisi perkiraannya sendiri.

| Tool yang dipanggil agen | Fungsi                                                            | Perlu persetujuan      |
| ------------------------ | ----------------------------------------------------------------- | ---------------------- |
| geocode\_titik           | Ubah alamat atau klik peta jadi koordinat                         | Tidak                  |
| query\_penduduk          | Kueri PostGIS jumlah penduduk dalam radius                        | Tidak                  |
| cari\_pusat\_aktivitas   | Kueri kampus, kantor, sekolah, stasiun di sekitar                 | Tidak                  |
| cari\_kompetitor         | Kueri usaha sejenis di DB, dilengkapi Google Places               | Tidak                  |
| estimasi\_sewa           | Interpolasi harga sewa dari dataset tim                           | Tidak                  |
| hitung\_skor             | Fungsi Python untuk skor berbobot                                 | Tidak                  |
| cari\_titik\_alternatif  | Nilai semua sel grid dalam radius 2 km, ambil 3 terbaik           | Tidak                  |
| proyeksi\_keuangan       | Model Huff dan hitung balik modal                                 | Gate 1 sebelum dikunci |
| buat\_laporan\_pdf       | Tulis berkas laporan kelayakan                                    | Tidak                  |
| kirim\_whatsapp          | _Webhook_ WhatsApp ke pemilik ruko (saat demo ke nomor tim)       | Gate 2                 |
| simpan\_draf\_nib\_kur   | Simpan draf data NIB atau KUR, tidak dikirim ke sistem pemerintah | Gate 2                 |

## Metode skor dan estimasi omzet

Skor dihitung dengan rumus berbobot yang transparan, bukan model kotak hitam. Kota Bogor dibagi menjadi grid sel 250 m. Setiap faktor di setiap sel diubah menjadi persentil 0 sampai 100 dibanding seluruh sel di kota, lalu dijumlahkan sesuai bobot jenis usaha.

```latex
Skor = \sum_{k} w_k \cdot persentil_k, \quad \sum_k w_k = 1
```

Contoh bobot awal untuk coffee shop. Bobot ini asumsi tim yang nanti dikalibrasi (lihat validasi di bawah).

| Faktor                                             | Bobot coffee shop | Arah                    |
| -------------------------------------------------- | ----------------- | ----------------------- |
| Pusat aktivitas (kampus, kantor, sekolah, stasiun) | 25%               | makin banyak makin baik |
| Kepadatan kompetitor sejenis                       | 20%               | makin padat makin buruk |
| Penduduk dalam radius 1 km                         | 15%               | makin banyak makin baik |
| Indikator daya beli                                | 15%               | makin tinggi makin baik |
| Perkiraan sewa                                     | 10%               | makin murah makin baik  |
| Akses jalan utama dan transportasi umum            | 10%               | makin dekat makin baik  |
| Magnet pengunjung luar kota (wisata, mal)          | 5%                | makin dekat makin baik  |

**Estimasi omzet** memakai model gravitasi Huff, model klasik untuk memperkirakan pangsa pembeli sebuah toko dibanding pesaing di sekitarnya. Peluang warga di sel _i_ memilih toko _j_:

```latex
P_{ij} = \frac{A_j / d_{ij}^{\lambda}}{\sum_{k} A_k / d_{ik}^{\lambda}}
```

A adalah daya tarik toko (luas atau rating), d adalah jarak, dan λ adalah sensitivitas jarak. Omzet bulanan dihitung dari jumlah P\_ij × jumlah orang di sel i × belanja per orang per bulan untuk kategori itu. Hasilnya ditampilkan sebagai rentang (pesimis, moderat, optimis), bukan satu angka.

**Validasi:** skor titik coffee shop yang sudah lama bertahan dan banyak ulasannya dibandingkan dengan skor titik acak. Kalau skor coffee shop yang bertahan rata-rata lebih tinggi, itu bukti sederhana bahwa skornya masuk akal. Hasil uji ini bisa dimasukkan ke proposal.

## Sumber data Bogor

Semua data diambil sekali, dibersihkan, lalu disimpan di database sendiri. Dengan begitu demo tetap stabil walaupun API luar sedang lambat atau kuotanya habis, dan ini dinilai di aspek stabilitas. Data yang sifatnya perkiraan diberi label “estimasi” di aplikasi.

| Poin analisis              | Sumber                                                                                                                                                                                                        | Kelayakan                                       |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------- |
| 1. Penduduk sekitar        | BPS: [Kota Bogor Dalam Angka](https://bogorkota.bps.go.id/en/publication/2025/02/28/1fb3052a263e78f589d4a8a2/kota-bogor-dalam-angka-2025.html) dan Kecamatan Dalam Angka (per kelurahan), dibagi rata ke grid | Bisa                                            |
| 2. Orang yang beraktivitas | OpenStreetMap lewat Overpass API: kampus, sekolah, kantor, stasiun, pasar                                                                                                                                     | Bisa                                            |
| 3. Keramaian per jam       | Tidak ada API resmi. Perkiraan dari jam buka dan jenis tempat di sekitar, ditambah survei kecil oleh tim di beberapa titik                                                                                    | Perkiraan                                       |
| 4. Kompetitor              | OpenStreetMap, ditambah Google Places API (ada kuota gratis bulanan, cek [halaman harga](https://developers.google.com/maps/billing-and-pricing/pricing))                                                     | Bisa                                            |
| 5. Daya beli               | BPS hanya per kota. Perkiraan dari kepadatan bank, ATM, mal, minimarket, dan kafe premium di sekitar titik                                                                                                    | Perkiraan                                       |
| 6. Pengunjung luar kota    | BPS kunjungan wisata, lokasi tempat wisata, hotel, dan stasiun dari OpenStreetMap                                                                                                                             | Perkiraan                                       |
| 7. Biaya sewa              | Tidak ada API. Tim mengumpulkan 50 sampai 100 contoh harga sewa ruko dari iklan publik, lalu menginterpolasi per wilayah                                                                                      | Dataset buatan tim                              |
| 8. Omzet dan laba          | Model Huff (bagian metode) dan asumsi yang divalidasi pengguna                                                                                                                                                | Bisa                                            |
| 9. Potensi berkembang      | Tren jumlah usaha baru di sekitar (dari tanggal data OSM) dan proyek infrastruktur yang diumumkan publik                                                                                                      | Perkiraan, tampilkan sebagai catatan kualitatif |

Guidebook mewajibkan data pribadi memakai data sintetis atau fiktif, dan semua sumber dicantumkan. Data di atas adalah data publik tentang tempat, bukan data pribadi, jadi aman dipakai asal sumbernya ditulis di README dan proposal.

## Arsitektur dan tech stack

Agen berjalan di backend. LLM hanya memutuskan tool mana yang dipanggil, sedangkan semua hitungan dilakukan kode dan database sendiri. Aksi yang keluar dari sistem harus melewati approval gate.

_Diagram: Agen di backend memanggil tool dan database; aksi keluar lewat approval gate (arsitektur sistem · frontend, backend agen, database, layanan luar)_

| Lapisan  | Pilihan                                                                        | Alasan                                                                          |
| -------- | ------------------------------------------------------------------------------ | ------------------------------------------------------------------------------- |
| Frontend | Next.js (TypeScript), Tailwind CSS, MapLibre GL atau Leaflet, deploy di Vercel | Peta interaktif, gratis untuk di-_deploy_                                       |
| Backend  | Python FastAPI, deploy di Cloud Run, Railway, atau Render                      | Pustaka geospasial (GeoPandas, Shapely) paling lengkap di Python                |
| Agen     | Gemini API dengan _function calling_, bisa memakai Google ADK atau LangGraph   | Lomba diadakan GDG, ada kuota gratis. Claude atau model lain bisa jadi cadangan |
| Database | Supabase PostgreSQL + PostGIS                                                  | Kueri radius cepat dan ada _auth_ untuk akun demo juri                          |
| Laporan  | WeasyPrint atau ReportLab                                                      | Membuat PDF laporan kelayakan                                                   |
| WhatsApp | Fonnte atau WhatsApp Cloud API                                                 | _Webhook_ kirim pesan setelah Gate 2                                            |

Guidebook meminta versi setiap pustaka dicantumkan di proposal, jadi versinya dicatat saat proyek dibuat.

## Jadwal dan pembagian peran

Waktu pengerjaan tersisa 17 hari. Aplikasi harus sudah ter-_deploy_ pada 4 Januari, supaya 5 dan 6 Januari bisa dipakai untuk video, poster, dan proposal.

_Diagram: Aplikasi ter-deploy 4 Januari, dua hari terakhir untuk berkas lomba (jadwal pengerjaan · 20 Desember 2026 sampai 6 Januari 2027)_

| Peran              | Tanggung jawab                                                      |
| ------------------ | ------------------------------------------------------------------- |
| Backend dan data   | ETL data BPS dan OSM, PostGIS, mesin skor, model Huff               |
| Agen AI            | Orkestrator Gemini, definisi tool, Gate 1 dan Gate 2, log tool call |
| Frontend dan UI/UX | Peta, panel skor, layar persetujuan, poster                         |
| Dokumen dan QA     | Proposal, README, video demo, pengujian alur dari awal sampai akhir |

Kalau anggota tim kurang dari 4 orang, peran Dokumen dan QA dibagi ke semua anggota. Jumlah anggota tim belum diketahui.

## Risiko dan cara menjawab juri

| Risiko atau pertanyaan juri                | Jawaban atau mitigasi                                                                                                                                                                                        |
| ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| “Seberapa akurat prediksinya?”             | Skor bersifat relatif dan transparan, bukan janji keberhasilan. Setiap faktor menunjukkan sumbernya, dan uji validasi membandingkan coffee shop yang bertahan dengan titik acak.                             |
| Data keramaian dan sewa hanya perkiraan    | Diberi label “estimasi” di aplikasi. Metodenya dijelaskan di proposal, dan pengguna bisa mengganti angkanya di Gate 1.                                                                                       |
| AI mengarang angka                         | Semua angka berasal dari tool (database dan fungsi Python). LLM hanya merencanakan langkah dan merangkai penjelasan. Log setiap pemanggilan tool tampil di layar, dan ini juga wajib terlihat di video demo. |
| API luar lambat atau kuota habis saat demo | Data utama sudah disimpan di database sendiri. Siapkan model LLM cadangan dan video demo cadangan untuk final.                                                                                               |
| Waktu hanya sekitar 17 hari                | Ruang lingkup dikunci: Kota Bogor dan 3 jenis usaha. Kalau waktu mepet, fitur 5 cukup berupa laporan PDF dan satu _webhook_ WhatsApp.                                                                        |
| Ditanya kode secara mendalam saat final    | Setiap anggota memegang satu modul, tetapi semua anggota ikut _code review_ supaya bisa menjelaskan seluruh alur.                                                                                            |
| Video harus satu take tanpa potongan       | Latih skenario demo 2 sampai 3 kali dengan akun demo dan data yang sama sebelum merekam.                                                                                                                     |
