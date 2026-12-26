# Data isian manual

Berkas CSV di folder ini boleh disunting tim. Jalankan `npm run data` setelah mengubahnya.

| Berkas                   | Isi                                                                              | Sumber                                                                                                                                                                                        |
| ------------------------ | -------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `penduduk_kelurahan.csv` | Jumlah Penduduk di tiap kelurahan                                                | [Dukcapil Kota Bogor, Data Agregat Penduduk Semester I 2025](<https://adm-ppid.kotabogor.go.id/dokumen/1786507797_DATA-AGREGAT-PENDUDUK-SEMESTER-I-2025%20(1).pdf>), kode Kemendagri dari OSM |
| `kampus.csv`             | Penggabungan objek kampus dan jumlah mahasiswanya. Baris `abaikan` tidak dipakai | Tertulis di setiap baris. Yang kosong memakai angka bawaan                                                                                                                                    |
| `orang_bawaan.csv`       | Jumlah orang bawaan per jenis sekolah, kampus, dan kantor                        | Tertulis di setiap baris. Yang bertulisan "Asumsi tim" perlu diperiksa tim                                                                                                                    |
| `kawasan_tertutup.csv`   | Kawasan yang tidak bisa dipakai usaha tetapi belum terbaca dari OSM              | Pendataan tim                                                                                                                                                                                 |
| `parameter.json`         | Bobot dasar, bentuk Faktor Kompetitor, radius, dan ambang Status Lahan           | PRD bagian 9 dan Tech Spec bagian 6                                                                                                                                                           |

Data OSM: © OpenStreetMap contributors, lisensi ODbL.

Belanja makanan dan minuman jadi di `parameter.json` berasal dari [BPS, pengeluaran per kapita seminggu menurut kabupaten/kota](https://www.bps.go.id/indicator/5/2123/1/rata-rata-pengeluaran-perkapita-seminggu-menurut-kelompok-makanan-minuman-jadi-per-kabupaten-kota.html): Rp93.298 per minggu di Kota Bogor tahun 2025, dikali 30/7.

## Uji validasi skor

Uji ini memeriksa apakah skor memang lebih tinggi di tempat coffee shop yang sudah mapan, sesuai PRD 9.3.

1. Jalankan `npm run validasi -- kandidat`. Perintah ini membuat `sampel_mapan.csv` berisi 100 coffee shop acak.
2. Periksa **berurutan dari atas**, supaya pilihannya tidak condong ke tempat yang sudah dikenal. Isi `buka_2_tahun` dan `ramai` dengan `ya` atau `tidak`, dan tulis sumbernya.
3. Lanjutkan sampai minimal 30 coffee shop berisi `ya` di keduanya.
4. Jalankan `npm run validasi -- kalibrasi` untuk melihat hasil pada 70% sampel. Perintah ini boleh diulang.
5. Setelah parameternya final, jalankan `npm run validasi -- uji`. Hasilnya ditulis ke `docs/HASIL-VALIDASI.md`, dan data uji hanya dibuka sekali.

Setelah langkah 5, jangan ubah sampel atau parameter lagi. `sampel_mapan.csv` tidak masuk ke Git, jadi simpan salinannya.
