# 09: Gemini membaca brief dan menyusun rencana

**Yang dibangun:** Rencana Agen berubah sesuai isi brief, disertai alasan.

**Menunggu:** [06 Persetujuan Rencana sampai skor tampil](06-persetujuan-rencana-sampai-skor-tampil.md)

**Butuh dari tim:** Kunci Gemini

**PR:** 3

**Status:** menunggu kunci Gemini (kode dan tes selesai dengan AI tiruan)

## Syarat selesai

- [ ] "Target mahasiswa" dan "target keluarga, buka malam" memberi bobot berbeda.
- [x] Bobot bergeser paling banyak 10 poin, dan pemangkasannya terlihat.
- [x] Bila AI gagal, model cadangan lalu rencana standar dipakai tanpa memutus alur.
- [x] Nomor dan nama penerima tidak pernah dikirim ke Gemini.
- [x] Setelah 300 analisis dalam sehari, rencana standar dipakai tanpa memanggil Gemini.

## Catatan

Dibangun dan diuji dengan AI tiruan. Saat `GEMINI_API_KEY` sudah diisi, yang masih perlu diperiksa dengan Gemini asli:

- Bentuk skema dan permintaannya diterima kedua model.
- Bobot memang berbeda untuk brief mahasiswa dan keluarga.
- Batas gratis Gemini cukup. Satu analisis memakai sekitar 4 panggilan.
