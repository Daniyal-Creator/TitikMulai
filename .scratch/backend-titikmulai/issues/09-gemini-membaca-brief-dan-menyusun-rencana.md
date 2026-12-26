# 09: Gemini membaca brief dan menyusun rencana

**Yang dibangun:** Rencana Agen berubah sesuai isi brief, disertai alasan.

**Menunggu:** [06 Persetujuan Rencana sampai skor tampil](06-persetujuan-rencana-sampai-skor-tampil.md)

**Butuh dari tim:** Kunci Gemini

**PR:** 3

**Status:** ready-for-agent

## Syarat selesai

- [ ] "Target mahasiswa" dan "target keluarga, buka malam" memberi bobot berbeda.
- [ ] Bobot bergeser paling banyak 10 poin, dan pemangkasannya terlihat.
- [ ] Bila AI gagal, model cadangan lalu rencana standar dipakai tanpa memutus alur.
- [ ] Nomor dan nama penerima tidak pernah dikirim ke Gemini.
- [ ] Setelah 300 analisis dalam sehari, rencana standar dipakai tanpa memanggil Gemini.
