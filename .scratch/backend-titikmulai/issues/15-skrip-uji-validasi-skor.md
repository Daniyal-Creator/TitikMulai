# 15: Skrip uji validasi skor

**Yang dibangun:** Tim menjalankan satu perintah dan mendapat hasil uji untuk proposal.

**Menunggu:** [02 Skor dan Status Lahan setiap Blok](02-skor-dan-status-lahan-setiap-blok.md)

**Butuh dari tim:** Minimal 30 coffee shop terverifikasi

**PR:** 5

**Status:** menunggu 30 coffee shop terverifikasi (skrip selesai)

## Syarat selesai

- [x] Memuat AUC, selang kepercayaan 95%, dan hasil tanpa Faktor Kompetitor.
- [x] Toko yang diuji tidak menilai dirinya sendiri.
- [x] Data uji akhir terpisah dari data kalibrasi.

## Catatan

Percobaan teknis dengan 40 kandidat acak yang **belum diverifikasi** memberi AUC 0,655 untuk skor penuh dan 0,735 tanpa Faktor Kompetitor (data kalibrasi). Ini bukan hasil validasi, tetapi bentuk Faktor Kompetitor perlu diperhatikan saat sampel aslinya sudah ada.
