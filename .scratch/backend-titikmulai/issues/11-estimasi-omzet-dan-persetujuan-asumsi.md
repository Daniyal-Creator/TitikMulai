# 11: Estimasi Omzet dan Persetujuan Asumsi

**Yang dibangun:** Pengguna melihat tiga skenario omzet, mengubah asumsinya, lalu mengunci hasilnya.

**Menunggu:** [06 Persetujuan Rencana sampai skor tampil](06-persetujuan-rencana-sampai-skor-tampil.md)

**Butuh dari tim:** Tidak ada

**PR:** 4

**Status:** menunggu keputusan pesaing tak tercatat

## Syarat selesai

- [x] Modal Rp30 juta dan Rp300 juta memberi rentang berbeda.
- [x] Skala toko, porsi pembeli, belanja, dan harga bisa diubah, dan omzet dihitung ulang di server.

Syarat "Laporan ditolak sebelum asumsi disetujui" dipindahkan ke ticket 12, karena laporannya baru dibuat di sana.

## Temuan: omzet terlalu tinggi dengan rumus PRD

Rumus Huff di PRD membagi seluruh belanja warga hanya ke usaha yang tercatat di OSM. Toko di tempat sepi mendapat semua pembeli di sekitarnya, sejauh apa pun, sehingga lokasi buruk justru beromzet tinggi.

Koreksi yang diuji menambahkan sejumlah usaha sejenis yang dianggap selalu ada 250 m dari setiap pembeli walaupun tidak tercatat. Angkanya untuk skala toko sedang, dari semua Blok yang dinilai:

| Jenis Usaha   | Pesaing tak tercatat | Omzet moderat (median) | Transaksi per hari | Korelasi skor dan omzet |
| ------------- | -------------------- | ---------------------- | ------------------ | ----------------------- |
| Coffee shop   | 0 (rumus PRD)        | Rp180 juta             | 240                | −0,36                   |
| Coffee shop   | 5 (usulan)           | Rp60 juta              | 80                 | +0,49                   |
| Kedai makanan | 0 (rumus PRD)        | Rp300 juta             | 500                | −0,44                   |
| Kedai makanan | 20 (usulan)          | Rp72 juta              | 120                | +0,56                   |

Nilai usulan adalah asumsi, bukan hasil kalibrasi. Survei transaksi harian beberapa gerai bisa memperbaikinya. Parameternya `omzet.pesaing_tak_tercatat` di `etl/manual/parameter.json`, dan sekarang masih 0.
