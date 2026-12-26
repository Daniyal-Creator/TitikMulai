# 02: Skor dan Status Lahan setiap Blok

**Yang dibangun:** Setiap Blok punya Status Lahan, nilai enam Faktor, dan skor untuk kedua Jenis Usaha.

**Menunggu:** [01 Database lokal dan Blok Kota Bogor](01-database-lokal-dan-blok-kota-bogor.md)

**Butuh dari tim:** Tidak ada

**PR:** 1

**Status:** selesai

## Syarat selesai

- [x] Ketiga Status Lahan ada, dan Blok tidak layak tidak punya skor.
- [x] Satu objek hanya dihitung di satu Faktor, dan semua nilai berada di 0–100.
- [x] Jumlah orang yang berupa perkiraan bertanda estimasi, dan sumber angka lainnya tercatat.
- [x] Perilaku Faktor Kompetitor di kawasan kafe padat diperiksa dan dilaporkan sebelum ticket ditutup.

## Temuan: Faktor Kompetitor

Keputusan 26 Desember 2026: memakai persentil yang hanya dihitung antar-Blok yang berkompetitor.

Dengan rumus PRD, 60% Blok tidak punya coffee shop dalam 500 m. Persentil terkecil Blok yang berkompetitor menjadi 60, sama dengan P1, sehingga bagian "naik" tidak pernah terpakai.

| Coffee shop                                          | Rumus PRD | Persentil hanya antar-Blok yang berkompetitor |
| ---------------------------------------------------- | --------- | --------------------------------------------- |
| Kafe di Blok yang nilainya di bawah Blok kosong (40) | 59%       | 33%                                           |
| AUC Faktor Kompetitor saja                           | 0,459     | 0,718                                         |
| AUC skor penuh                                       | 0,812     | 0,860                                         |

AUC skor tanpa Faktor Kompetitor adalah 0,856. Semua AUC di sini hanya petunjuk awal: memakai seluruh kafe OSM, tanpa _leave-one-out_ dan tanpa data uji terpisah. Uji validasi resmi ada di ticket 15.
