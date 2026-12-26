# TitikMulai

TitikMulai membantu calon pemilik usaha F&B kecil di Kota Bogor menilai dan memilih lokasi usaha berdasarkan data, dengan agen AI yang bekerja di bawah kendali pengguna.

## Language

### Pengguna dan usaha

**Calon Pemilik Usaha**:
Pelanggan utama, yaitu perorangan atau kelompok yang akan membuka usaha F&B mikro atau kecil di Kota Bogor, berapa pun modalnya.
_Avoid_: user, UMKM (terlalu luas), investor

**Jenis Usaha**:
Kategori usaha yang didukung, hanya **coffee shop** dan **kedai makanan**. Setiap jenis usaha punya bobot faktor sendiri.
_Avoid_: kategori bisnis, sektor

**Brief Usaha**:
Tujuan usaha yang ditulis Calon Pemilik Usaha dalam bahasa sehari-hari (jenis usaha, modal, target pembeli), yang menjadi masukan agen.
_Avoid_: prompt, query, input

### Lokasi dan penilaian

**Titik**:
Satu koordinat di Kota Bogor yang sedang dinilai, dipilih lewat peta atau alamat.
_Avoid_: lokasi (terlalu umum), spot, pin

**Wilayah Layanan**:
Batas administratif Kota Bogor (6 kecamatan, 68 kelurahan). Titik di luar batas ini tidak dinilai.
_Avoid_: Bogor (ambigu dengan Kabupaten Bogor)

**Blok**:
Satu kotak 250 m × 250 m di Wilayah Layanan dengan kode seperti "C14". Skor sebuah Titik adalah skor Blok tempat Titik itu berada.
_Avoid_: sel, grid (di UI), zona, area

**Status Lahan**:
Penilaian apakah sebuah Blok bisa dipakai untuk usaha menurut data peta: **Layak**, **Layak bersyarat**, atau **Tidak layak**. Ini estimasi, bukan zonasi atau izin resmi.
_Avoid_: zonasi, izin lokasi

**Peta Blok**:
Peta seluruh Blok di Wilayah Layanan yang menampilkan Status Lahan dan Jenis Usaha terbaik, dihitung dengan bobot standar, bukan bobot Rencana Agen.
_Avoid_: heatmap, monitor area, peta keramaian

**Skor Kecocokan Lokasi**:
Angka 0–100 yang menunjukkan seberapa cocok satu Jenis Usaha dengan lingkungan sebuah Titik, dibanding titik lain di Wilayah Layanan. Skor ini relatif, **bukan** peluang usaha berhasil, dan ditulis "78/100", bukan "78%".
_Avoid_: persentase keberhasilan, persentase kecocokan, prediksi keberhasilan, peluang sukses, skor kelayakan

**Peringkat Kota**:
Persentase titik lain di Wilayah Layanan yang skornya lebih rendah dari Titik ini untuk Jenis Usaha yang sama ("lebih cocok dari 78% titik lain"). Ini satu-satunya angka persen yang boleh melekat pada skor.
_Avoid_: persentil (di UI), akurasi

**Faktor**:
Satu aspek penilaian Titik (misalnya pusat aktivitas atau kepadatan kompetitor) yang menyumbang ke Skor Kecocokan Lokasi sesuai bobotnya.
_Avoid_: variabel, fitur, parameter

**Penduduk**:
Orang yang tinggal di sekitar Titik, menurut data kependudukan per kelurahan.
_Avoid_: populasi (ambigu)

**Populasi Siang**:
Orang yang beraktivitas di sekitar Titik tetapi tidak tinggal di sana, seperti mahasiswa, siswa, dan pekerja. Bersama Penduduk, keduanya membentuk calon pembeli dalam Estimasi Omzet.
_Avoid_: pengunjung, traffic, keramaian

**Titik Alternatif**:
Salah satu dari tiga titik dengan Skor Kecocokan Lokasi tertinggi dalam radius pencarian di sekitar Titik yang dipilih pengguna.
_Avoid_: rekomendasi lokasi, saran titik

**Estimasi Omzet**:
Rentang perkiraan omzet bulanan (pesimis, moderat, optimis) untuk satu Jenis Usaha di sebuah Titik, berdasarkan asumsi yang disetujui pengguna. Tidak mencakup laba, biaya sewa, atau balik modal.
_Avoid_: proyeksi keuangan, prediksi omzet, ramalan, keuntungan

**Daya Tarik Bawaan**:
Skala toko (kecil, sedang, besar) yang ditentukan aturan tetap dari modal di Brief Usaha dan dipakai dalam Estimasi Omzet. Tidak memengaruhi Skor Kecocokan Lokasi.
_Avoid_: kelas modal, rating toko

### Kolaborasi agen dan pengguna

**Rencana Agen**:
Langkah analisis dan penyesuaian (bobot, radius, filter) yang disusun agen dari Brief Usaha, ditampilkan ke pengguna beserta alasannya.
_Avoid_: pipeline, workflow

**Gerbang Persetujuan**:
Titik ketika agen berhenti dan menunggu keputusan pengguna sebelum hasil dikunci atau aksi dikirim keluar sistem.
_Avoid_: konfirmasi, popup, approval (gunakan hanya di teks berbahasa Inggris)

**Persetujuan Rencana**:
Gerbang Persetujuan pertama: pengguna menjalankan atau mengubah Rencana Agen sebelum analisis berjalan.

**Persetujuan Asumsi**:
Gerbang Persetujuan kedua: pengguna memvalidasi asumsi (misalnya harga jual dan porsi belanja) sebelum Estimasi Omzet dikunci.
_Avoid_: Gate 1

**Persetujuan Aksi**:
Gerbang Persetujuan ketiga: pengguna mengizinkan aksi yang keluar dari sistem, yaitu mengirim Laporan Lokasi lewat WhatsApp ke Penerima Laporan. Pilihan **Batal** bersifat final: tidak ada pesan yang terkirim, dan Laporan Lokasi tetap bisa diunduh.
_Avoid_: Gate 2

**Laporan Lokasi**:
Berkas PDF hasil analisis satu Titik: Skor Kecocokan Lokasi beserta Faktor-nya, Titik Alternatif, Estimasi Omzet, dan checklist survei lapangan.
_Avoid_: laporan kelayakan, report

**Penerima Laporan**:
Kontak WhatsApp yang dipilih Calon Pemilik Usaha untuk menerima Laporan Lokasi, misalnya dirinya sendiri, mitra usaha, atau keluarga yang ikut memodali.
_Avoid_: pemilik ruko, target pesan
