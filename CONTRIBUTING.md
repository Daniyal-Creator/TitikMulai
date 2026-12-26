# Panduan Kontribusi

Panduan ini berlaku untuk semua orang yang mengubah repo TitikMulai, termasuk pemilik repo.

## Persiapan

Pasang Node.js 24, Git, dan [GitHub CLI](https://cli.github.com/). Untuk backend dan data, pasang juga [uv](https://docs.astral.sh/uv/) dan Docker. Lalu:

```bash
git clone https://github.com/Daniyal-Creator/TitikMulai.git
cd TitikMulai
npm ci
npm ci --prefix frontend
```

Siapkan database lokal beserta data Kota Bogor:

```bash
npm run data
```

Perintah ini aman diulang. Data mentah disimpan di `etl/mentah/` dan tidak masuk ke Git.

Backend berjalan di Docker, sama seperti versi live, karena pembuat PDF tidak tersedia di Windows. Jalankan aplikasinya di dua terminal, lalu buka <http://localhost:3000>:

```bash
npm run backend
npm run dev --prefix frontend
```

## 1. `main` selalu siap rilis

`main` hanya berubah lewat pull request (PR) yang lolos CI. Tidak ada push langsung, termasuk oleh pemilik repo.

## 2. Buat cabang dari `main` terbaru

Satu cabang untuk satu pekerjaan, dan umurnya pendek.

```bash
git switch main
git pull --ff-only
git switch -c feat/login-google
```

Nama cabang terdiri dari awalan dan deskripsi singkat dengan tanda hubung.

| Awalan      | Dipakai untuk                                    | Contoh                   |
| ----------- | ------------------------------------------------ | ------------------------ |
| `feat/`     | Fitur baru                                       | `feat/login-google`      |
| `fix/`      | Perbaikan bug                                    | `fix/skor-sel-kosong`    |
| `refactor/` | Perubahan struktur kode tanpa mengubah perilaku  | `refactor/pisah-huff`    |
| `test/`     | Penambahan atau perbaikan tes                    | `test/gerbang-aksi`      |
| `docs/`     | Dokumen                                          | `docs/perbarui-prd`      |
| `chore/`    | Konfigurasi, dependensi, CI, dan pekerjaan rutin | `chore/perbarui-next-js` |

## 3. Jalankan pemeriksaan sebelum push

Jalankan pemeriksaan yang sama dengan CI:

```bash
npm run lint
npm run format:check
npm run cek:frontend
npm run db
npm run cek:backend
```

Bila `format:check` gagal, jalankan `npm run format`, lalu periksa perubahannya sebelum commit.

Bila PR mengubah ETL atau data, jalankan juga `npm run data` lalu `npm run cek:data`. Keduanya memakai data asli, jadi tidak berjalan di CI.

Pemeriksaan baru ditambahkan ke [ci.yml](.github/workflows/ci.yml), bagian ini, dan [template PR](.github/pull_request_template.md). Nama job CI tidak boleh diubah karena dipakai oleh branch protection. Build di CI memakai nilai environment variable palsu, dan tes yang butuh layanan asli tidak dijalankan di CI.

## 4. Tulis pesan commit dan judul PR

Formatnya `jenis: deskripsi singkat`, dengan huruf kecil di awal deskripsi.

Jenis yang boleh dipakai: `feat`, `fix`, `refactor`, `test`, `docs`, `chore`, `perf`, `style`, `ci`, `build`, `revert`.

```bash
git add frontend/app/masuk
git commit -m "feat: tambahkan login google"
```

Commit merge dari langkah 7 boleh memakai pesan bawaan Git.

## 5. Buka pull request

```bash
git push -u origin feat/login-google
gh pr create --base main --title "feat: tambahkan login google" --web
```

Isi PR mengikuti template:

- **Ringkasan:** masalah yang diselesaikan dan alasannya.
- **Perubahan:** apa yang berubah dan mengapa.
- **Verifikasi:** perintah yang benar-benar dijalankan dan hasilnya. Untuk perubahan tampilan, sertakan screenshot mobile dan desktop.
- **Catatan:** batasan atau hal yang ditunda.

## 6. Jaga isi commit dan PR

Commit dan isi PR tidak boleh memuat:

- baris `Co-Authored-By` milik alat AI atau tulisan "Generated with ...";
- kunci API, token, atau isi file env. Hanya `.env.example` tanpa nilai rahasia yang boleh di-commit.

CI menolak tanda tangan otomatis, tetapi tidak memeriksa rahasia. Periksa sendiri dengan `git diff --staged` sebelum commit. Bila rahasia terlanjur di-push, segera cabut dan ganti kuncinya, karena menghapusnya dari commit tidak cukup.

## 7. Perbarui cabang dan selesaikan konflik

Bila cabang tertinggal dari `main` atau mengalami konflik:

```bash
git fetch origin
git merge origin/main
```

Bila ada konflik, sunting file yang ditandai, lalu:

```bash
git add <file-yang-diselesaikan>
git commit
```

Setelah itu, jalankan ulang semua pemeriksaan di langkah 3 dan push. Jangan rebase, jangan force-push, dan jangan membuang kode orang lain. Tanyakan kepada penulisnya bila maksud kodenya tidak jelas.

## 8. Merge

Merge hanya dengan **Squash and merge**, setelah CI hijau dan cabang memuat `main` terbaru. Penulis PR boleh merge sendiri tanpa menunggu review.

```bash
gh pr checks
gh pr merge --squash
```

Judul dan isi PR menjadi commit permanen di `main`, jadi rapikan keduanya sebelum merge. Cabang di GitHub dihapus otomatis. Bersihkan cabang lokal:

```bash
git switch main
git pull --ff-only
git branch -D feat/login-google
```

`-D` diperlukan karena squash membuat commit baru, sehingga Git tidak mengenali cabang lokal sebagai sudah di-merge. Pastikan PR memang sudah di-merge sebelum menjalankannya.
