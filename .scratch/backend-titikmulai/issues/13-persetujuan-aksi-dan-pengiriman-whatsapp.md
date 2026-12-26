# 13: Persetujuan Aksi dan pengiriman WhatsApp

**Yang dibangun:** Pengguna memeriksa pratinjau, lalu mengirim laporan atau membatalkannya.

**Menunggu:** [12 Laporan Lokasi PDF](12-laporan-lokasi-pdf.md)

**Butuh dari tim:** Token Fonnte dan nomor pengirim

**PR:** 5

**Status:** menunggu token Fonnte (alur lengkap sudah jalan dengan pengirim tiruan)

## Syarat selesai

- [x] Batal menghasilkan nol pengiriman, dan klik Kirim dua kali menghasilkan tepat satu.
- [x] Pratinjau sama persis dengan pesan yang terkirim.
- [x] Nomor terhapus setelah pengiriman, baik berhasil maupun gagal.
- [ ] Pesan diterima di nomor tim lewat Fonnte.

## Sisa pekerjaan

- Buat pengirim Fonnte dengan bentuk yang sama seperti `PengirimTiruan`, lalu pasang bila `FONNTE_TOKEN` terisi. Balasan `status: true` berarti pesan masuk antrean, belum tentu sampai.
- Terapkan `WA_MODE=daftar_izin`, supaya pengiriman bisa dibatasi ke nomor tim.
- Sebelum rilis, jalankan migrasi `008_kirim.sql` dan isi `ALAMAT_PUBLIK=https://titikmulai.vercel.app` di Vercel. Server live menolak menyala bila alamatnya bukan HTTPS.
- Untuk latihan demo berulang, naikkan `KUOTA_KIRIM_PENGUNJUNG`, karena bawaannya hanya 3 per hari.
