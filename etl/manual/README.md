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
