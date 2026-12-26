# 10: Gemini menjalankan tool dan menulis penjelasan

**Yang dibangun:** Agen memilih tool berikutnya sendiri dan menjelaskan hasilnya dengan bahasa awam.

**Menunggu:** [07 Titik Alternatif dan catatan data tipis](07-titik-alternatif-dan-catatan-data-tipis.md), [09 Gemini membaca brief dan menyusun rencana](09-gemini-membaca-brief-dan-menyusun-rencana.md)

**Butuh dari tim:** Kunci Gemini

**PR:** 3

**Status:** menunggu kunci Gemini (kode dan tes selesai dengan AI tiruan)

## Syarat selesai

- [x] Tool wajib yang terlewat tetap dijalankan kode.
- [x] Penjelasan yang memuat angka di luar hasil tool diganti templat.
- [x] Agen memperluas pencarian saat kompetitor sedikit.
- [ ] Hasil tampil paling lama 45 detik setelah Jalankan.

## Catatan

Dibangun dan diuji dengan AI tiruan. Saat `GEMINI_API_KEY` sudah diisi, yang masih perlu diperiksa dengan Gemini asli:

- Waktu dari Jalankan sampai hasil. Batas kode: 25 detik untuk memilih tool dan 8 detik untuk penjelasan.
- Seberapa sering penjelasannya ditolak pemeriksa angka.
