# 04: Uji deploy awal ke Vercel dan Supabase

**Yang dibangun:** Peta Blok terbuka di alamat publik, dan batasan Vercel sudah terbukti aman.

**Menunggu:** [03 Peta Blok asli di dashboard](03-peta-blok-asli-di-dashboard.md)

**Butuh dari tim:** Akun Supabase dan Vercel

**PR:** 2

**Status:** selesai

## Syarat selesai

- [x] Peta Blok tampil dari database Supabase.
- [x] Contoh PDF dan aliran kejadian berjalan di alamat publik.
- [x] Waktu mulai server dan perkiraan CPU per analisis tercatat.
- [x] Ada keputusan tertulis: tetap di Vercel atau pindah ke Railway.

## Hasil uji di Vercel, 26 Desember 2026

Alamat: <https://titikmulai.vercel.app>, wilayah Singapura (sin1), paket gratis.

| Uji                                              | Hasil                                              |
| ------------------------------------------------ | -------------------------------------------------- |
| PDF pertama setelah server mulai                 | 1,5 detik                                          |
| PDF berikutnya                                   | 0,2–0,5 detik                                      |
| CPU untuk satu PDF                               | 0,06–0,11 detik                                    |
| Aliran kejadian                                  | Setiap kejadian tiba satu per satu, tidak tertahan |
| Aliran 60 detik                                  | Lengkap, tidak terputus                            |
| Permintaan database pertama setelah server mulai | 3,1 detik                                          |
| Peta Blok, 1.963 Blok                            | 0,8 detik, lalu dari cache Vercel                  |
| Pemeriksaan Titik dan brief                      | 0,1–0,2 detik                                      |

**Keputusan: tetap di Vercel.** Railway tetap menjadi cadangan karena Dockerfile-nya sama. CPU untuk satu analisis penuh diukur lagi di ticket 14, setelah agen dan Gemini tersambung.

Database Supabase memakai paket gratis di Singapura lewat _session pooler_, dan kuncinya hanya tersimpan di Vercel.
