# 12: Laporan Lokasi PDF

**Yang dibangun:** Pengguna mengunduh laporan lengkap, dan siapa pun yang punya tautannya bisa membukanya.

**Menunggu:** [07 Titik Alternatif dan catatan data tipis](07-titik-alternatif-dan-catatan-data-tipis.md), [11 Estimasi Omzet dan Persetujuan Asumsi](11-estimasi-omzet-dan-persetujuan-asumsi.md)

**Butuh dari tim:** Tidak ada

**PR:** 4

**Status:** selesai

## Syarat selesai

- [x] PDF memuat skor, Faktor, peta, alternatif, omzet beserta asumsinya, checklist survei, keterbatasan, dan sumber data.
- [x] Nomor penerima tidak ada di PDF.
- [x] PDF yang gagal bisa dibuat ulang tanpa mengulang analisis.
- [x] Laporan ditolak sebelum asumsi disetujui.

## Catatan

PDF tidak disimpan di Supabase Storage seperti di Tech Spec. Isinya digambar ulang dari hasil yang sudah terkunci saat dibuka, lalu disimpan sementara oleh CDN Vercel. Ini menghemat penyimpanan paket gratis dan menghilangkan satu sumber kegagalan.
