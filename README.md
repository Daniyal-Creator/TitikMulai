# TitikMulai

TitikMulai membantu calon pemilik usaha kuliner di Kota Bogor menilai sebuah lokasi sebelum menyewanya. Ceritakan rencana usahamu dan pilih titik di peta. Agen AI menyusun rencana analisis, menghitung skor kecocokan, mencari titik lain yang lebih baik, memperkirakan omzet, lalu membuat laporannya.

**Coba langsung:** <https://titikmulai.vercel.app/dashboard>

Semua fitur bisa dipakai tanpa login. Juri bisa memakai akun demo dengan batas analisis yang lebih longgar: `demo@titikmulai.vercel.app`, kata sandi `bogor-kopi-2027`.

## Cara memakai

1. Klik titik di peta atau cari alamatnya.
2. Tulis rencana usahamu, misalnya "Buka coffee shop, modal 150 juta, target mahasiswa".
3. Periksa rencana agen, lalu tekan **Jalankan**.
4. Lihat skor, enam Faktor beserta sumbernya, dan Titik Alternatif.
5. Periksa asumsi omzet, lalu tekan **Setujui**.
6. Unduh laporannya, atau lihat pratinjau pesan WhatsApp sebelum menekan **Kirim**.

Agen selalu berhenti di tiga titik untuk menunggu keputusanmu: rencana, asumsi, dan pengiriman.

## Cara kerja

| Bagian   | Teknologi                                       | Tugas                                                                    |
| -------- | ----------------------------------------------- | ------------------------------------------------------------------------ |
| Frontend | Next.js, MapLibre                               | Peta, kartu persetujuan, dan hasil                                       |
| Backend  | FastAPI, LangGraph                              | Agen, dua belas _tool_, dan API                                          |
| AI       | Gemini, dengan model cadangan dan mode tanpa AI | Membaca brief, mengusulkan bobot, memilih _tool_, dan menulis penjelasan |
| Database | PostgreSQL dan PostGIS                          | Nilai setiap Blok 250 m, sesi, dan log                                   |
| Data     | ETL Python yang dijalankan dari laptop          | Mengubah data mentah menjadi nilai setiap Blok                           |
| Laporan  | WeasyPrint                                      | PDF dengan peta dari data sendiri                                        |

**AI tidak pernah membuat angka.** Skor, peringkat, omzet, dan Status Lahan dihitung kode dan database. Bobot usulan AI dibatasi 10 poin dari bobot dasar, dan penjelasan yang memuat angka di luar hasil _tool_ diganti kalimat baku. Bila AI tidak tersedia, seluruh alur tetap berjalan dengan rencana standar.

Rancangan lengkapnya ada di [PRD](docs/PRD.md), [Tech Spec](docs/TECH-SPEC.md), [glosarium](CONTEXT.md), dan [catatan keputusan](docs/adr).

## Menjalankan di laptop

Butuh Node.js 24, Docker, dan [uv](https://docs.astral.sh/uv/).

```bash
npm ci
npm ci --prefix frontend
npm run data
```

`npm run data` menyalakan database lokal dan mengisinya dengan data Kota Bogor. Setelah itu, jalankan dua perintah ini di terminal terpisah, lalu buka <http://localhost:3000>:

```bash
npm run backend
npm run dev --prefix frontend
```

Aplikasi berjalan tanpa kunci apa pun. Untuk memakai AI dan WhatsApp sungguhan, salin `backend/.env.example` menjadi `backend/.env`, isi `GEMINI_API_KEY` dan `FONNTE_TOKEN`, lalu jalankan ulang backend. Tanpa `FONNTE_TOKEN`, pengiriman hanya simulasi.

## Pemeriksaan

```bash
npm run cek:frontend
npm run cek:backend
npm run cek:data
```

`cek:backend` memakai kota buatan, sedangkan `cek:data` memeriksa data asli hasil ETL. Uji validasi skor dijelaskan di [etl/manual](etl/manual/README.md). Cara mengirim perubahan ada di [CONTRIBUTING.md](CONTRIBUTING.md).

## Sumber data

| Data                                                    | Sumber                                                       |
| ------------------------------------------------------- | ------------------------------------------------------------ |
| Batas wilayah, jalan, tempat usaha, kampus, dan sekolah | © OpenStreetMap contributors, lisensi ODbL                   |
| Penduduk per kelurahan                                  | Dukcapil Kota Bogor, Semester I 2025                         |
| Belanja makanan dan minuman jadi                        | BPS, pengeluaran per kapita Kota Bogor 2025                  |
| Jumlah mahasiswa, siswa, dan pekerja                    | Angka publik per lembaga. Sisanya perkiraan dan diberi label |
| Peta dasar                                              | OpenFreeMap dan OpenMapTiles, dari data OpenStreetMap        |

Tautan dan catatan setiap sumber ada di [etl/manual/README.md](etl/manual/README.md).

## Keterbatasan

- Skor menilai kecocokan lokasi dibanding titik lain di Kota Bogor, **bukan peluang usaha berhasil**.
- Data OpenStreetMap belum tentu lengkap, jadi pesaing tetap perlu dihitung di lapangan.
- Omzet adalah perkiraan dengan asumsi yang belum dikalibrasi survei. Sewa, gaji, dan laba tidak dihitung.
- Status Lahan berasal dari data peta, bukan izin resmi atau tata ruang.
- Baru mendukung coffee shop dan kedai makanan di dalam Kota Bogor.
