# 13: Persetujuan Aksi dan pengiriman WhatsApp

**Yang dibangun:** Pengguna memeriksa pratinjau, lalu mengirim laporan atau membatalkannya.

**Menunggu:** [12 Laporan Lokasi PDF](12-laporan-lokasi-pdf.md)

**Butuh dari tim:** Token Fonnte dan nomor pengirim

**PR:** 5

**Status:** menunggu token Fonnte (kode dan tes selesai)

## Syarat selesai

- [x] Batal menghasilkan nol pengiriman, dan klik Kirim dua kali menghasilkan tepat satu.
- [x] Pratinjau sama persis dengan pesan yang terkirim.
- [x] Nomor terhapus setelah pengiriman, baik berhasil maupun gagal.
- [ ] Pesan diterima di nomor tim lewat Fonnte.

## Sisa pekerjaan

- Isi `FONNTE_TOKEN` di Vercel, lalu kirim satu pesan ke nomor tim. Penghubung Fonnte dan `WA_MODE=daftar_izin` sudah dibuat dan diuji dengan jaringan tiruan.
- Sebelum rilis, jalankan migrasi `008_kirim.sql` dan isi `ALAMAT_PUBLIK=https://titikmulai.vercel.app` di Vercel. Server live menolak menyala bila alamatnya bukan HTTPS.
- Untuk latihan demo berulang, naikkan `KUOTA_KIRIM_PENGUNJUNG`, karena bawaannya hanya 3 per hari.
