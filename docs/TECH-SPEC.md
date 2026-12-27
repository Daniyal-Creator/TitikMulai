# Tech Spec — TitikMulai

|                 |                                                                                                               |
| --------------- | ------------------------------------------------------------------------------------------------------------- |
| Versi           | 1.0 · 23 Desember 2026                                                                                        |
| Acuan           | [PRD v1.2](PRD.md) (disetujui tim). Bila bertentangan, PRD yang berlaku                                       |
| Perubahan       | Hosting backend, cara menjalankan agen, dan penyimpanan riwayat mengikuti [plan 26 Desember](PLAN-BACKEND.md) |
| Glosarium       | [CONTEXT.md](../CONTEXT.md)                                                                                   |
| Target _deploy_ | 4 Januari 2027. Kode dibekukan 6 Januari 2027, 23.59 WIB                                                      |

Dokumen ini menjelaskan **cara membangun** isi PRD. Nilai bertanda **(awal)** adalah usulan untuk hal yang belum ditetapkan PRD. Semuanya disimpan sebagai parameter, jadi bisa diubah tanpa mengubah kode.

**Daftar isi:** [1 Keputusan teknis](#1-keputusan-teknis) · [2 Arsitektur](#2-arsitektur) · [3 Struktur repo](#3-struktur-repositori) · [4 Database](#4-skema-database) · [5 ETL](#5-pipeline-data-etl) · [6 Mesin skor](#6-mesin-skor) · [7 Estimasi Omzet](#7-estimasi-omzet) · [8 Agen](#8-agen) · [9 Tool](#9-kontrak-tool) · [10 API](#10-api-backend) · [11 Frontend](#11-frontend) · [12 Laporan & WhatsApp](#12-laporan-dan-whatsapp) · [13 Keamanan](#13-keamanan-privasi-dan-kuota) · [14 Kegagalan](#14-penanganan-kegagalan) · [15 Pengujian](#15-pengujian) · [16 Deploy](#16-deployment) · [17 Urutan kerja](#17-urutan-pengerjaan) · [18 Catatan & hal terbuka](#18-catatan-implementasi-dan-hal-terbuka)

---

## 1. Keputusan teknis

PRD bagian 12 dan 18 masih membuka beberapa pilihan. Spec ini memilih:

| Hal              | Pilihan                                                  | Alasan                                                                                               |
| ---------------- | -------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| Orkestrasi agen  | **LangGraph**                                            | `interrupt()` cocok langsung dengan tiga Gerbang Persetujuan, dan keadaan agen tersimpan di Postgres |
| Pemanggilan LLM  | **google-genai** langsung                                | Satu lapisan lebih sedikit, _function calling_ terlihat jelas di kode                                |
| Model utama      | `gemini-3.8-flash`                                       | Stabil, mendukung _function calling_ dan keluaran terstruktur, ada kuota gratis                      |
| Model cadangan   | `gemini-3.5-flash-lite`                                  | Kemampuan yang dibutuhkan sama, model berbeda                                                        |
| Peta             | **MapLibre GL** + _tile_ OpenFreeMap                     | Ribuan Blok digambar lewat WebGL, tanpa kunci API                                                    |
| Hosting backend  | **Vercel** Container Runtime (Docker), cadangan Railway  | Satu akun dan satu alamat dengan frontend. Dockerfile memuat pustaka sistem WeasyPrint               |
| PDF              | **WeasyPrint**                                           | Laporan ditulis sebagai HTML/CSS                                                                     |
| WhatsApp         | **Fonnte**                                               | Cukup satu panggilan HTTP                                                                            |
| Pencarian alamat | Tabel nama tempat dan jalan dari OSM di database sendiri | PRD bagian 10 melarang panggilan ke sumber data luar saat analisis                                   |

### Versi pustaka

Ini versi terbaru per 23 Desember 2026. Kunci versinya di `uv.lock` dan `package-lock.json` saat proyek dibuat, lalu salin ke proposal. Kalau `create-next-app` memilih versi TypeScript lain, ikuti pilihannya.

| Backend                       | Versi   | Lisensi    | Frontend              | Versi   | Lisensi    |
| ----------------------------- | ------- | ---------- | --------------------- | ------- | ---------- |
| Python                        | 3.13    | PSF        | next                  | 16.5.3  | MIT        |
| fastapi                       | 0.168.4 | MIT        | react                 | 19.3.1  | MIT        |
| uvicorn                       | 0.58.0  | BSD-3      | typescript            | 7.1.2   | Apache-2.0 |
| pydantic                      | 2.14.4  | MIT        | tailwindcss           | 4.3.5   | MIT        |
| langgraph                     | 1.3.6   | MIT        | maplibre-gl           | 6.23.1  | BSD-3      |
| langgraph-checkpoint-postgres | 3.3.0   | MIT        | @tanstack/react-query | 5.108.9 | MIT        |
| google-genai                  | 3.12.0  | Apache-2.0 | zod                   | 4.6.7   | MIT        |
| psycopg                       | 3.3.10  | LGPL-3.0   | vitest                | 5.1.2   | MIT        |
| geopandas                     | 1.2.1   | BSD-3      | @playwright/test      | 1.66.1  | Apache-2.0 |
| shapely                       | 2.2.0   | BSD-3      |                       |         |            |
| sse-starlette                 | 4.0.1   | BSD-3      |                       |         |            |
| httpx                         | 0.29.0  | BSD-3      |                       |         |            |
| weasyprint                    | 70.0    | BSD-3      |                       |         |            |
| pytest                        | 9.2.0   | MIT        |                       |         |            |

> **Wajib Python 3.11 ke atas.** Pada Python 3.10, `interrupt()` gagal di jalur _async_ dengan pesan "Called get_config outside of a runnable context". GeoPandas dan LangGraph versi di atas juga mensyaratkan 3.11.

---

## 2. Arsitektur

```mermaid
flowchart LR
  U[Browser] -->|HTTPS + SSE| B
  U -->|halaman| V[Next.js · Vercel]
  U -->|tile peta| T[OpenFreeMap]
  subgraph R[Vercel Container]
    B[FastAPI] --> G[Graf agen LangGraph]
    G --> K[12 tool Python]
    B --> P[WeasyPrint]
  end
  G -->|function calling| L[Gemini]
  K --> D[(Supabase<br/>PostgreSQL + PostGIS)]
  G -->|checkpoint| D
  P --> S[(Supabase Storage)]
  K -->|setelah Persetujuan Aksi| W[Fonnte] --> H[WhatsApp]
  E[ETL offline] -->|Dukcapil, BPS, OSM, PDDikti, Dapodik| D
```

Prinsip yang mengikat semua modul:

1. **LLM tidak menghasilkan angka hasil.** Skor, peringkat, omzet, dan Status Lahan selalu berasal dari kode atau SQL.
2. **Semua yang berat dihitung lebih dulu.** Nilai mentah dan persentil per sel dibuat saat ETL. Saat analisis, backend hanya menggabungkan bobot.
3. **Aksi keluar hanya terjadi di satu tempat**, yaitu permintaan Kirim di Persetujuan Aksi. Pengiriman tidak lewat graf agen, supaya tidak pernah diulang dari _checkpoint_.
4. **Frontend tidak mengakses database.** Semua lewat FastAPI.

---

## 3. Struktur repositori

```text
titikmulai/
├── README.md               # 9 bagian wajib guidebook
├── LICENSE
├── CONTEXT.md
├── docs/                   # PRD, tech spec, ADR
├── backend/
│   ├── Dockerfile
│   ├── pyproject.toml
│   ├── app/
│   │   ├── main.py         # FastAPI, CORS, health
│   │   ├── config.py       # environment variable
│   │   ├── api/            # router per sumber daya
│   │   ├── agen/
│   │   │   ├── graf.py     # node, edge, gerbang
│   │   │   ├── llm.py      # Gemini, cadangan, batas waktu
│   │   │   ├── brief.py    # urai brief: LLM + parser aturan
│   │   │   ├── rencana.py  # susun, validasi, rencana bawaan
│   │   │   └── prompt/
│   │   ├── tools/          # satu berkas per tool
│   │   ├── inti/           # fungsi murni: skor.py, kompetitor.py, huff.py
│   │   ├── laporan/        # template HTML + peta SVG
│   │   └── db/             # pool, kueri, migrasi SQL
│   └── tests/
├── etl/
│   ├── 01_batas_grid.py … 07_persentil.py
│   ├── validasi/           # uji validasi PRD 9.3
│   ├── manual/             # CSV isian tim
│   └── mentah/             # hasil unduhan, masuk .gitignore
└── frontend/
    ├── app/                # halaman Next.js
    ├── komponen/
    ├── lib/                # klien API, SSE, skema zod
    └── e2e/                # Playwright
```

`inti/` tidak boleh mengimpor database, LLM, atau FastAPI. Dengan begitu semua rumus bisa diuji cepat dan mudah dijelaskan ke juri.

---

## 4. Skema database

Semua tabel berada di skema `tm`, bukan `public`, supaya tidak terbuka lewat Data API Supabase. Koordinat disimpan dalam EPSG:4326, sedangkan jarak dan luas dihitung di EPSG:32748 (UTM 48S, satuan meter).

```sql
create extension if not exists postgis;
create extension if not exists pg_trgm;
create schema if not exists tm;

-- DATA REFERENSI (diisi ETL)
create table tm.kelurahan (
  id serial primary key, nama text not null, kecamatan text not null,
  penduduk int not null, tahun_data int not null,
  geom geometry(MultiPolygon, 4326) not null
);

create table tm.sel (                       -- satu sel = satu Blok
  id serial primary key,
  kode text unique not null,                -- "C14"
  geom geometry(Polygon, 4326) not null,
  pusat geometry(Point, 32748) not null,
  kelurahan_id int references tm.kelurahan,
  penduduk real not null default 0,
  populasi_siang real not null default 0,
  porsi_non_usaha real not null,            -- 0..1
  status_lahan text not null check (status_lahan in ('layak','bersyarat','tidak_layak')),
  penyebab text[] not null default '{}'     -- {'sungai','makam'}
);
create index on tm.sel using gist (geom);
create index on tm.sel using gist (pusat);

create table tm.objek (                     -- satu objek hanya punya satu Faktor
  id bigserial primary key,
  osm_id text unique,                       -- "node/123"
  faktor text not null check (faktor in ('aktivitas','kompetitor','daya_beli','akses','magnet')),
  subtipe text not null,                    -- 'kampus','bank','halte',...
  jenis_usaha text,                         -- hanya untuk kompetitor
  nama text, orang real,                    -- mahasiswa/siswa/pekerja
  estimasi boolean not null default false,
  sumber text not null, diambil_pada date not null,
  geom geometry(Geometry, 32748) not null
);
create index on tm.objek using gist (geom);

create table tm.lahan_non_usaha (           -- untuk cek Titik secara persis
  id serial primary key, jenis text not null,
  geom geometry(MultiPolygon, 32748) not null
);
create index on tm.lahan_non_usaha using gist (geom);

create table tm.tempat (                    -- pencarian alamat
  id serial primary key, nama text not null, jenis text not null,
  geom geometry(Point, 4326) not null
);
create index on tm.tempat using gin (nama gin_trgm_ops);

create table tm.faktor_sel (
  sel_id int references tm.sel, jenis_usaha text not null,
  radius_m int not null,                    -- 500, 1000, 1500, 2000
  faktor text not null,
  nilai_mentah real not null, nilai real not null,  -- nilai: 0..100
  primary key (jenis_usaha, radius_m, faktor, sel_id)
);

create table tm.parameter (                 -- bobot, P1, P2, lambda, ambang
  versi int primary key, isi jsonb not null, aktif boolean not null default false
);
create unique index satu_parameter_aktif on tm.parameter (aktif) where aktif;

-- DATA SESI
create table tm.sesi (
  id uuid primary key, token_hash text not null, pengunjung_hash text not null,
  status text not null, versi_parameter int references tm.parameter,
  brief_teks text not null, titik geometry(Point, 4326) not null,
  mode_rencana text,                        -- 'llm' | 'cadangan' | 'bawaan'
  hasil jsonb, dibuat timestamptz not null default now()
);

create table tm.kejadian (                  -- log tool call sekaligus sumber SSE
  id bigserial primary key, sesi_id uuid not null references tm.sesi on delete cascade,
  tipe text not null, isi jsonb not null, dibuat timestamptz not null default now()
);
create index on tm.kejadian (sesi_id, id);

create table tm.persetujuan (               -- jejak keputusan pengguna
  id bigserial primary key, sesi_id uuid not null references tm.sesi on delete cascade,
  gerbang text not null check (gerbang in ('rencana','asumsi','aksi')),
  keputusan text not null, isi jsonb, dibuat timestamptz not null default now(),
  unique (sesi_id, gerbang)
);

create table tm.laporan (
  token text primary key, sesi_id uuid unique not null references tm.sesi on delete cascade,
  path_storage text not null, dibuat timestamptz not null default now()
);

create table tm.penerima_sementara (        -- dihapus setelah kirim atau 15 menit
  sesi_id uuid primary key references tm.sesi on delete cascade,
  pratinjau_id uuid not null default gen_random_uuid(),   -- berganti setiap kali ditinjau
  nomor text not null, pesan text not null, kedaluwarsa timestamptz not null
);

create table tm.kuota (
  kunci text, tanggal date, jumlah int not null default 0,
  primary key (kunci, tanggal)
);
```

Tabel _checkpoint_ LangGraph dibuat oleh `AsyncPostgresSaver.setup()` saat migrasi.

---

## 5. Pipeline data (ETL)

ETL dijalankan dari laptop, bukan di server. Setiap langkah aman diulang dan menyimpan unduhan mentah di `etl/mentah/`.

| Langkah           | Isi                                                                              | Keluaran                            |
| ----------------- | -------------------------------------------------------------------------------- | ----------------------------------- |
| 01 Batas & grid   | Batas Kota Bogor, grid 250 m di EPSG:32748, kode Blok (kolom huruf, baris angka) | `kelurahan`, `sel`                  |
| 02 OSM            | Unduh lewat Overpass sekali, simpan JSON, petakan tag ke Faktor                  | `objek`, `tempat`                   |
| 03 Status Lahan   | Gabungkan poligon non-usaha, hitung porsi per sel                                | `lahan_non_usaha`, `sel`            |
| 04 Penduduk       | Bagi penduduk kelurahan ke sel menurut luas irisan                               | `sel.penduduk`                      |
| 05 Populasi Siang | Cocokkan kampus, sekolah, dan kantor dengan data jumlah orang                    | `objek.orang`, `sel.populasi_siang` |
| 06 Nilai mentah   | Hitung 6 Faktor untuk tiap sel, jenis usaha, dan radius                          | `faktor_sel.nilai_mentah`           |
| 07 Persentil      | Ubah menjadi 0–100, hanya dari sel yang dinilai                                  | `faktor_sel.nilai`                  |

**Overpass.** Server publik sering penuh. Pada 23 Desember beberapa permintaan mendapat 502 dan 504 sebelum berhasil. Pakai satu kueri per kelompok tag, jeda yang berlipat (45, 90, 180 detik), dan jangan ulangi kalau JSON sudah ada.

**Ukuran data OSM (23 Desember 2026):** 347 kafe, 816 restoran, 127 _fast food_, 951 sekolah, 34 kampus, 171 kantor, 158 bank, 317 ATM, 153 minimarket, 45 halte, dan 72 makam.

### Pemetaan tag ke Faktor

Urutan tabel adalah prioritas. Objek yang cocok dengan dua baris hanya masuk ke baris pertama. Ini cara menerapkan aturan "satu objek, satu Faktor".

| Faktor                     | Tag OSM                                                                     |
| -------------------------- | --------------------------------------------------------------------------- |
| Kompetitor · coffee shop   | `amenity=cafe`, `shop=coffee`                                               |
| Kompetitor · kedai makanan | `amenity=restaurant`, `fast_food`, `food_court`                             |
| Aktivitas                  | `amenity=university`, `college`, `school`, dan `office=*`                   |
| Daya beli                  | `amenity=bank`, `atm`, dan `shop=convenience` yang bermerek jaringan        |
| Akses                      | `highway=trunk`, `primary`, `secondary`, `bus_stop`, dan `railway=station`  |
| Magnet                     | `tourism=attraction`, `museum`, `hotel`, `shop=mall`, `amenity=marketplace` |

- ATM yang berada di dalam poligon bank atau berjarak < 30 m dari bank digabung dengan bank tersebut.
- Kampus atau sekolah yang tercatat sebagai titik dan poligon digabung berdasarkan nama dan jarak < 150 m.
- Sekolah yang tidak cocok dengan Dapodik memakai median jenjangnya dan ditandai `estimasi = true`. Dahulukan kampus dan SMA/SMK karena jumlah orangnya besar.
- Data survei tim dimasukkan ke OSM. **Jangan menyalin dari Google Maps**, karena lisensinya tidak mengizinkan.

### Status Lahan

| Jenis    | Tag                                                                                                          |
| -------- | ------------------------------------------------------------------------------------------------------------ |
| Air      | `natural=water`, `waterway=riverbank`. Garis `river` tanpa poligon diberi _buffer_ 10 m, `stream` 3 m (awal) |
| Makam    | `landuse=cemetery`, `amenity=grave_yard`                                                                     |
| Rel      | `railway=rail` dengan _buffer_ 6 m (awal)                                                                    |
| Hijau    | `leisure=park`, `garden`, `nature_reserve`, `landuse=forest`                                                 |
| Tertutup | `landuse=military`, dan kawasan dari CSV pendataan tim                                                       |

- Poligon digabung (`ST_Union`) sebelum luasnya dihitung, supaya tumpang tindih tidak terhitung dua kali.
- Porsi ≥ 50% berarti `tidak_layak`, 10–50% berarti `bersyarat`. Bangunan tua (`historic=*`) dan permukiman padat tanpa akses juga berarti `bersyarat`.
- ETL berhenti dengan error kalau salah satu dari tiga status tidak punya Blok, karena PRD F3 mewajibkan ketiganya tampil.

---

## 6. Mesin skor

### 6.1 Nilai mentah per Faktor

| Faktor     | Nilai mentah                                                                          | Radius                |
| ---------- | ------------------------------------------------------------------------------------- | --------------------- |
| Aktivitas  | Jumlah `orang` pada objek aktivitas                                                   | mengikuti rencana     |
| Penduduk   | Jumlah penduduk sel                                                                   | mengikuti rencana     |
| Daya beli  | Jumlah bank, ATM, dan minimarket modern                                               | mengikuti rencana     |
| Kompetitor | Σ (1 − jarak/500)                                                                     | tetap 500 m (PRD 9.1) |
| Akses      | Jarak ke jalan utama dan ke halte/stasiun terdekat, rata-rata dua persentilnya (awal) | tidak dipakai         |
| Magnet     | Jarak ke magnet terdekat                                                              | tidak dipakai         |

PRD mengizinkan radius 500 m–2 km. Supaya persentil tetap bisa dihitung lebih dulu, nilainya dibatasi ke **500, 1000, 1500, atau 2000 m**, dengan bawaan 1000 m.

### 6.2 Persentil dan skor

- Persentil sel = persentase sel yang dinilai dengan nilai **lebih kecil** dari sel itu. Untuk Akses dan Magnet, jarak lebih dekat berarti nilai lebih besar.
- Sel `tidak_layak` tidak ikut dihitung.
- Skor Titik = skor Blok tempat Titik berada. Jelaskan ini di antarmuka.

```sql
-- $1 jenis_usaha, $2 radius, $3 bobot sebagai jsonb {"aktivitas": 38, ...}
with skor as (
  select f.sel_id, sum(f.nilai * ($3::jsonb ->> f.faktor)::real) / 100 as skor
  from tm.faktor_sel f
  where f.jenis_usaha = $1 and f.radius_m = $2
  group by f.sel_id
)
select sel_id, skor,
       floor(100 * percent_rank() over (order by skor)) as peringkat_kota
from skor;
```

`percent_rank()` menghasilkan persentase sel lain yang skornya lebih rendah, sesuai definisi Peringkat Kota. Label mengikuti PRD: 90–100 Sangat cocok, 60–89 Cocok, 40–59 Cocok dengan catatan, 0–39 Kurang cocok. Label ditentukan dari skor yang sudah dibulatkan.

### 6.3 Faktor Kompetitor

```python
def nilai_kompetitor(kepadatan, p1=60, p2=80, kosong=40, jenuh=20):
    nilai = np.full(len(kepadatan), kosong)
    ada = kepadatan > 0
    p = persentil(kepadatan[ada])   # hanya di antara sel yang punya kompetitor
    nilai[ada] = np.interp(p, [0, p1, p2, 100], [kosong, 100, 100, jenuh])
    return nilai
```

Sel tanpa kompetitor sengaja tidak ikut dalam persentil. Alasan dan angkanya ada di [bagian 18](#18-catatan-implementasi-dan-hal-terbuka).

### 6.4 Validasi bobot dari agen

```python
def sesuaikan_bobot(dasar, usulan, geser=10):
    """Jepit tiap bobot ke [max(0, dasar-10), dasar+10], lalu paksa total = 100."""
    lo = {k: max(0, v - geser) for k, v in dasar.items()}
    hi = {k: v + geser for k, v in dasar.items()}
    w = {k: min(hi[k], max(lo[k], usulan.get(k, dasar[k]))) for k in dasar}
    # Selisih dibebankan dulu ke Faktor yang tidak diusulkan agen, baru ke semua.
    for kandidat in ([k for k in w if k not in usulan], list(w)):
        sisa = 100 - sum(w.values())
        batas = hi if sisa > 0 else lo
        ruang = {k: abs(batas[k] - w[k]) for k in kandidat}
        total = sum(ruang.values())
        if total and abs(sisa) > 1e-9:
            porsi = min(1, abs(sisa) / total)
            for k in kandidat:
                w[k] += (batas[k] - w[k]) * porsi
    return {k: round(v, 2) for k, v in w.items()}
```

- Contoh: usulan aktivitas 30 → 38 menghasilkan aktivitas tetap 38, sedangkan lima Faktor lain turun sedikit.
- Batas bawah 0 mencegah Magnet (bobot dasar 8%) menjadi negatif.
- Bandingkan usulan dengan hasilnya. Kalau berbeda, kirim catatan "dipangkas" ke kartu Rencana Agen.
- Batas ±10 hanya berlaku untuk LLM. Pengguna boleh mengatur bobot 0–100 selama totalnya 100.

### 6.5 Titik Alternatif

1. Ambil sel dalam `radius_cari_m` (500–2000, bawaan 2000) yang tidak `tidak_layak` dan lolos filter rencana.
2. Hanya ambil sel dengan skor lebih tinggi dari skor Titik.
3. Urutkan menurun, lalu pilih tiga dengan jarak antarsel minimal 400 m (awal), supaya hasilnya tidak bertetangga semua.
4. Kalau kosong, kembalikan `sudah_terbaik = true`. Kalau hanya ada satu atau dua, tampilkan seadanya.

### 6.6 Peta Blok

Peta Blok memakai **bobot dasar dan radius 1000 m** untuk kedua Jenis Usaha, dan dihitung sekali saat ETL. Jenis terbaik adalah yang skornya lebih tinggi, dan selisih < 5 poin ditandai "setara".

Skor di Peta Blok bisa berbeda dari panel hasil, karena panel memakai bobot Rencana Agen. Kartu Blok wajib menulis "memakai bobot standar".

---

## 7. Estimasi Omzet

```python
def omzet(sel, kompetitor, titik, A, belanja, porsi_siang, lam, n_tak_tercatat, d_min=125):
    """sel: [(x, y, penduduk, populasi_siang)], koordinat dalam meter."""
    d = lambda a, b: max(d_min, ((a[0]-b[0])**2 + (a[1]-b[1])**2) ** 0.5)
    total = 0.0
    for s in sel:
        saya = A / d(s, titik) ** lam
        lain = sum(1.0 / d(s, k) ** lam for k in kompetitor)
        lain += n_tak_tercatat / 250 ** lam
        total += saya / (saya + lain) * (s[2] + s[3] * porsi_siang) * belanja
    return total
```

`d_min` 125 m (setengah sel) mencegah pembagian dengan nol. Versi produksi sebaiknya memakai matriks NumPy, dengan hasil yang dicocokkan ke fungsi ini.

**Rentang.** Menaikkan λ bisa menaikkan atau menurunkan omzet, tergantung letak toko. Karena itu rentang diambil dari semua kombinasi:

| Skenario | λ                                    | Pengali belanja |
| -------- | ------------------------------------ | --------------- |
| Pesimis  | nilai terendah dari 1,5 · 2,0 · 2,5  | 0,75            |
| Moderat  | 2,0                                  | 1,00            |
| Optimis  | nilai tertinggi dari 1,5 · 2,0 · 2,5 | 1,25            |

**Parameter:**

| Parameter                                        | Nilai                                                  | Bisa diubah pengguna                   |
| ------------------------------------------------ | ------------------------------------------------------ | -------------------------------------- |
| A toko pengguna: kecil / sedang / besar          | 0,6 / 1,0 / 1,6 (awal)                                 | Ya                                     |
| A kompetitor                                     | 1,0                                                    | Tidak                                  |
| Porsi Populasi Siang yang menjadi pembeli        | 0,30 (awal)                                            | Ya                                     |
| Porsi belanja coffee shop / kedai makanan        | 10% / 40% (awal) dari belanja makanan dan minuman jadi | Ya, sebagai rupiah per orang per bulan |
| Pengeluaran makanan dan minuman jadi per kapita  | Diisi dari BPS. Aplikasi menolak menyala kalau kosong  | Tidak                                  |
| Pesaing tak tercatat coffee shop / kedai makanan | 5 / 20 pada jarak 250 m (awal)                         | Tidak                                  |
| Harga per transaksi                              | Rp25.000 / Rp20.000 (awal)                             | Ya                                     |
| Hari buka per bulan                              | 30 (awal)                                              | Tidak                                  |

Transaksi per hari = omzet moderat ÷ harga per transaksi ÷ hari buka. Tampilkan omzet dibulatkan ke Rp100.000 terdekat.

**Daya Tarik Bawaan** mengikuti ambang PRD 9.2:

| Jenis Usaha   | Kecil       | Sedang        | Besar        |
| ------------- | ----------- | ------------- | ------------ |
| Coffee shop   | < Rp50 juta | Rp50–200 juta | > Rp200 juta |
| Kedai makanan | < Rp30 juta | Rp30–150 juta | > Rp150 juta |

Modal kosong berarti sedang, disertai catatan. Modal tidak memengaruhi skor.

---

## 8. Agen

### 8.1 Graf

```mermaid
stateDiagram-v2
  [*] --> susun_rencana
  susun_rencana --> gerbang_rencana
  gerbang_rencana --> analisis: Jalankan
  analisis --> hitung_omzet
  hitung_omzet --> gerbang_asumsi
  gerbang_asumsi --> buat_laporan: Setujui
  buat_laporan --> [*]
```

Graf berhenti setelah laporan jadi. Persetujuan Aksi ditangani API (bagian 12).

Penguraian brief dan pengecekan Titik terjadi **sebelum** graf dimulai, karena keduanya bisa menolak atau bertanya balik.

```python
class Keadaan(TypedDict, total=False):
    sesi_id: str
    brief: dict        # jenis_usaha, modal, target, preferensi
    titik: dict        # lat, lon, sel_id
    rencana: dict      # bobot, radius_analisis_m, radius_cari_m, filter, alasan
    hasil: dict        # skor, faktor, alternatif, catatan
    asumsi: dict
    omzet: dict
    laporan_token: str

async def gerbang_rencana(s: Keadaan):
    jawaban = interrupt({"gerbang": "rencana", "data": s["rencana"]})
    return {"rencana": jawaban["rencana"]}
```

Aturan memakai `interrupt()`:

- Saat dilanjutkan, node diulang **dari awal**. Karena itu node gerbang hanya berisi `interrupt()`, dan efek samping berada di node berikutnya.
- `thread_id` sama dengan `sesi.id`. Lanjutkan dengan `Command(resume=...)`.
- Validasi jawaban pengguna di API sebelum memanggil `resume`.
- **Nomor WhatsApp tidak boleh masuk ke `Keadaan` atau `resume`**, karena keduanya tersimpan di _checkpoint_.

### 8.2 Mengurai brief

LLM mengembalikan skema terstruktur ini:

```python
class BriefTerurai(BaseModel):
    jenis_usaha: Literal["coffee_shop", "kedai_makanan", "tidak_didukung", "tidak_disebut"]
    jenis_disebut: str | None      # "laundry", untuk pesan penolakan
    modal_rupiah: int | None
    target: list[Literal["mahasiswa", "pelajar", "pekerja", "keluarga", "wisatawan"]]
    waktu_buka: Literal["pagi", "siang", "malam"] | None
    preferensi: list[str]
```

`brief.py` juga berisi **parser aturan** (kata kunci dan regex, termasuk "150 juta", "150jt", dan "Rp150.000.000"). Parser ini dipakai saat LLM mati. Kalau hasil modal dari LLM dan parser berbeda, tampilkan angkanya untuk dikonfirmasi pengguna di kartu rencana.

### 8.3 Rencana Agen

```json
{
  "langkah": ["query_penduduk", "cari_pusat_aktivitas", "cari_kompetitor", "..."],
  "bobot": {"aktivitas": 38, "kompetitor": 18.33, "penduduk": 13.33,
            "daya_beli": 13.33, "akses": 10.33, "magnet": 6.67},
  "radius_analisis_m": 1000,
  "radius_cari_m": 2000,
  "filter": {"hanya_layak": false, "maks_jarak_jalan_m": null},
  "penyesuaian": [{"kunci": "aktivitas", "dari": 30, "ke": 38,
                   "alasan": "Target mahasiswa beraktivitas di sekitar kampus."}],
  "dipangkas": [],
  "mode": "llm"
}
```

Brief dan rencana dibaca dalam **satu** panggilan, supaya hemat kuota. LLM hanya mengusulkan bobot yang ingin diubah beserta alasannya. Alasan yang memuat angka diganti kalimat umum. Kode menjalankan `sesuaikan_bobot()`, membulatkan radius ke pilihan terdekat, dan melengkapi langkah wajib yang terlewat.

### 8.4 Loop analisis

Gemini hanya **memilih** tool. Kode yang memeriksa, menjalankan, dan mencatatnya. Setiap tool adalah satu langkah graf yang tersimpan:

```text
ulangi maksimal 8 putaran atau 25 detik, selama masih ada tool wajib:
    minta_langkah: gemini(instruksi, target, hasil sejauh ini, tools yang belum jalan)
    buang panggilan yang tidak diizinkan, berulang, atau prasyaratnya belum terpenuhi
    tidak ada panggilan yang sah: kode melanjutkan sisanya sendiri
    jalankan_langkah: jalankan → catat kejadian, satu per satu
minta LLM menulis penjelasan (bila gagal, pakai templat)
```

- Setiap permintaan **berdiri sendiri**. Hasil sejauh ini dikirim ulang, bukan riwayat percakapan. Tanda tangan penalaran Gemini terikat pada modelnya, jadi dengan riwayat, analisis tidak bisa pindah model atau dilanjutkan server lain dari _checkpoint_.
- Matikan _automatic function calling_ di SDK.
- Kode mengisi Titik, Jenis Usaha, bobot, dan radius dari rencana yang disetujui. LLM hanya boleh memilih radius perluasan kompetitor.
- `kirim_whatsapp`, `buat_laporan_pdf`, dan `estimasi_omzet` **tidak pernah** diberikan ke loop ini.
- Prasyarat: `hitung_skor` membutuhkan penduduk, aktivitas, kompetitor, akses, dan klasifikasi blok. `cari_titik_alternatif` membutuhkan `hitung_skor`.

**Perilaku adaptif yang harus terlihat di demo:** kalau `cari_kompetitor` mengembalikan `data_tipis = true` (kurang dari 3 dalam 500 m), agen boleh memanggilnya lagi dengan radius sampai 2000 m untuk memberi konteks, lalu menulis catatan keterbatasan. Faktor skor tetap memakai 500 m.

**Penjelasan LLM.** Kode memeriksa semua angka dalam teks. Kalau ada angka yang tidak ada di hasil _tool_, persen selain Peringkat Kota, tautan, atau klaim peluang berhasil, pakai penjelasan templat.

### 8.5 Ketahanan LLM

| Urutan | Mode                    | Kondisi pindah                                                                 |
| ------ | ----------------------- | ------------------------------------------------------------------------------ |
| 1      | `gemini-3.8-flash`      | Batas waktu 8 detik, 429, atau 5xx                                             |
| 2      | `gemini-3.5-flash-lite` | Kondisi yang sama                                                              |
| 3      | Rencana bawaan          | Tanpa LLM: parser aturan, bobot dasar, urutan _tool_ tetap, penjelasan templat |

Setelah model utama gagal tiga kali berturut-turut, lewati model itu selama 60 detik. Mode 3 menampilkan "AI sedang tidak tersedia, memakai rencana standar". `LLM_MODE=mati` memaksa mode 3 untuk pengujian. Kalau brief sudah dibaca tanpa AI, sisa sesinya juga berjalan tanpa AI. Tingkat berpikir memakai `low`, karena `gemini-3.8-flash` tidak mendukung `minimal`.

---

## 9. Kontrak _tool_

Setiap _tool_ adalah fungsi Python dengan masukan dan keluaran Pydantic, dibungkus satu dekorator yang mencatat nama, masukan ringkas, hasil ringkas, durasi, dan status ke `tm.kejadian`.

| _Tool_                  | Argumen dari LLM | Keluaran utama                              | Dipanggil oleh       |
| ----------------------- | ---------------- | ------------------------------------------- | -------------------- |
| `geocode_titik`         | —                | `lat, lon, nama`                            | API                  |
| `cek_wilayah_layanan`   | —                | `boleh, alasan, titik_terdekat`             | API                  |
| `query_penduduk`        | `radius_m`       | `jumlah, tahun_data`                        | Loop                 |
| `cari_pusat_aktivitas`  | `radius_m`       | `objek[], populasi_siang`                   | Loop                 |
| `cari_kompetitor`       | `radius_m`       | `objek[], jumlah, data_tipis`               | Loop                 |
| `hitung_akses`          | —                | `jarak_jalan_m, jarak_transit_m`            | Loop                 |
| `klasifikasi_blok`      | —                | `kode, status, penyebab, jenis_terbaik`     | Loop                 |
| `hitung_skor`           | —                | `skor, label, peringkat_kota, faktor[6]`    | Loop                 |
| `cari_titik_alternatif` | `radius_m`       | `alternatif[0..3], sudah_terbaik`           | Loop                 |
| `estimasi_omzet`        | —                | `pesimis, moderat, optimis, transaksi_hari` | Graf dan API         |
| `buat_laporan_pdf`      | —                | `token, url`                                | Graf                 |
| `kirim_whatsapp`        | —                | `hasil, id_pesan, alasan, simulasi`         | API, setelah gerbang |

`hitung_skor` mengembalikan rincian untuk **keenam** Faktor: nilai mentah, persentil, bobot, kontribusi, sumber, dan tanda estimasi. Dengan cara ini Daya beli dan Magnet, yang tidak punya _tool_ sendiri di PRD, tetap punya baris log.

**`cek_wilayah_layanan`** memeriksa tiga hal secara berurutan:

1. Titik di dalam batas Kota Bogor.
2. Titik **tidak berada di dalam poligon** `lahan_non_usaha`.
3. Blok Titik tidak berstatus `tidak_layak`.

Pemeriksaan kedua diperlukan karena sungai jarang menutup ≥ 50% Blok 250 m. Tanpa itu, klik di badan sungai bisa lolos dan syarat terima F1 gagal. Titik pengganti adalah titik terdekat di luar poligon non-usaha dan di dalam Blok yang dinilai.

---

## 10. API backend

Awalan `/api/v1`, format JSON. Endpoint sesi membutuhkan `Authorization: Bearer <token_sesi>`, yang hanya diberikan sekali saat sesi dibuat.

| Metode | Path                          | Fungsi                                                |
| ------ | ----------------------------- | ----------------------------------------------------- |
| GET    | `/tempat?q=`                  | Cari alamat atau nama tempat (`geocode_titik`)        |
| POST   | `/titik/cek`                  | Cek Titik sebelum memulai                             |
| POST   | `/sesi`                       | Urai brief, cek Titik, cek kuota, mulai agen          |
| GET    | `/sesi/{id}`                  | Keadaan lengkap, untuk muat ulang halaman             |
| GET    | `/sesi/{id}/kejadian`         | Aliran SSE                                            |
| POST   | `/sesi/{id}/rencana`          | **Persetujuan Rencana**                               |
| POST   | `/sesi/{id}/asumsi/pratinjau` | Hitung ulang omzet tanpa mengunci                     |
| POST   | `/sesi/{id}/asumsi`           | **Persetujuan Asumsi**                                |
| PUT    | `/sesi/{id}/penerima`         | Simpan penerima sementara, kembalikan pratinjau pesan |
| POST   | `/sesi/{id}/aksi`             | **Persetujuan Aksi**: `kirim` atau `batal`            |
| GET    | `/laporan/{token}.pdf`        | Unduh laporan, tanpa login                            |
| GET    | `/blok`                       | GeoJSON Peta Blok, di-_cache_                         |
| GET    | `/lapisan/{faktor}`           | GeoJSON kompetitor atau pusat aktivitas               |
| POST   | `/masuk`                      | Akun demo                                             |
| GET    | `/sehat`                      | Cek aplikasi, database, dan versi parameter           |

### Status sesi

`menyusun_rencana` → `menunggu_rencana` → `menganalisis` → `menunggu_asumsi` → `membuat_laporan` → `menunggu_aksi` → `mengirim` → `selesai`

`gagal` bisa terjadi dari status mana pun. Laporan bisa diunduh sejak `menunggu_aksi`.

Perubahan status dilakukan dengan `update … where status = 'menunggu_rencana'`. Kalau tidak ada baris yang berubah, balas 409. Ini mencegah klik ganda mengirim dua pesan.

### Contoh `POST /sesi`

```json
{"brief": "Buka coffee shop, modal 150 juta, target mahasiswa", "lat": -6.5995, "lon": 106.8110}
```

| Hasil                | Balasan                                                                                            |
| -------------------- | -------------------------------------------------------------------------------------------------- |
| Berhasil             | `201 {"id": "…", "token": "…", "status": "menyusun_rencana"}`                                      |
| Brief kurang jelas   | `422 {"kode": "BRIEF_KURANG", "pertanyaan": "Anda ingin membuka coffee shop atau kedai makanan?"}` |
| Jenis tidak didukung | `422 {"kode": "JENIS_TIDAK_DIDUKUNG", "pesan": "Laundry belum didukung."}`                         |
| Di luar kota         | `422 {"kode": "DI_LUAR_WILAYAH", "titik_terdekat": {…}}`                                           |
| Lahan tidak layak    | `422 {"kode": "LAHAN_TIDAK_LAYAK", "penyebab": "sungai", "titik_terdekat": {…}}`                   |
| Kuota habis          | `429 {"kode": "KUOTA_HABIS", "coba_lagi": "2026-12-24T00:00:00+07:00"}`                            |

### Kejadian SSE

```text
id: 1042
event: tool_selesai
data: {"tool":"cari_kompetitor","masukan":{"radius_m":500},"ringkas":"12 coffee shop","durasi_ms":84}
```

Jenis kejadian: `status`, `tool_mulai`, `tool_selesai`, `tool_gagal`, `gerbang`, `peringatan`, dan `selesai`.

- Kejadian ditulis ke `tm.kejadian` lebih dulu, lalu dialirkan. Klien yang terputus mengirim `Last-Event-ID` dan menerima yang terlewat.
- Kirim _ping_ tiap 15 detik.
- Frontend memakai `fetch` dengan _stream_, bukan `EventSource`, karena `EventSource` tidak bisa mengirim header `Authorization`.
- Frontend dan backend berada di satu alamat. Aliran yang diputus Vercel setelah 300 detik disambung ulang oleh frontend.

---

## 11. Frontend

Satu halaman utama: peta memenuhi layar, dengan panel langkah di samping (di ponsel menjadi lembar bawah).

| Komponen             | Isi                                                                | Status sesi             |
| -------------------- | ------------------------------------------------------------------ | ----------------------- |
| `FormBrief`          | Teks brief, contoh brief, pencarian alamat                         | belum ada sesi          |
| `DialogTitikDitolak` | Alasan dan tombol pindah ke titik terdekat                         | belum ada sesi          |
| `KartuRencana`       | Bobot sebelum/sesudah, alasan, tombol **Jalankan** dan **Ubah**    | `menunggu_rencana`      |
| `LogTool`            | Baris _tool call_ langsung, bisa dibuka rinciannya                 | selalu tampil           |
| `PanelSkor`          | "62/100 · Cocok", Peringkat Kota, 6 Faktor, sumber, label estimasi | sejak `menunggu_asumsi` |
| `DaftarAlternatif`   | Tiga titik dengan alasan, terhubung ke peta                        | sejak `menunggu_asumsi` |
| `KartuAsumsi`        | Asumsi, rentang omzet, tombol **Setujui**                          | `menunggu_asumsi`       |
| `KartuAksi`          | Penerima, pratinjau pesan, tombol **Kirim** dan **Batal**          | `menunggu_aksi`         |
| `PetaUtama`          | Titik, alternatif, kompetitor, aktivitas, Peta Blok                | selalu tampil           |

- Status server adalah satu-satunya acuan. Saat halaman dimuat ulang, ambil `GET /sesi/{id}` lalu sambungkan SSE. Id dan token disimpan di `sessionStorage`.
- Semua balasan API diperiksa dengan zod.
- Pratinjau asumsi memakai _debounce_ 300 ms.
- Peta Blok memakai satu sumber GeoJSON dengan dua gaya: Status Lahan dan Jenis Usaha terbaik. Jangan bedakan hanya dengan warna. Beri pola atau teks di kartu Blok.
- Atribusi "© OpenStreetMap contributors" dan OpenFreeMap selalu terlihat.
- Kalau WebGL atau _tile_ gagal, panel hasil tetap bisa dipakai.
- Skor ditulis "62/100", tidak pernah "62%". Kata "prediksi keberhasilan" tidak boleh muncul.

---

## 12. Laporan dan WhatsApp

**Laporan Lokasi** dibuat dari `sesi.hasil` yang sudah terkunci. Isinya: ringkasan, enam Faktor, peta, Titik Alternatif, Estimasi Omzet dan asumsinya, checklist survei, catatan keterbatasan, dan sumber data. Peta digambar sebagai SVG dari data sendiri, jadi tidak bergantung pada _tile_.

PDF tidak disimpan. Backend menggambarnya ulang dari `sesi.hasil` yang terkunci, menyajikannya lewat token acak 32 byte, dan CDN menyimpannya sementara. Nomor penerima tidak pernah dicantumkan.

**Urutan pengiriman:**

1. `PUT /penerima` menormalkan nomor ke format `62…`, menyimpan nomor dan pesannya sementara, lalu mengembalikan pratinjau beserta id-nya.
2. Pengguna menekan **Kirim**, yang menyertakan id pratinjau. Dalam satu transaksi, API mengubah status ke `mengirim`, **menghapus baris penerima**, memeriksa kuota, dan mencatat persetujuan. Id yang sudah terpakai, berganti, atau kedaluwarsa ditolak.
3. Setelah transaksi tersimpan, API memanggil pengirim dengan batas 20 detik.
4. Berhasil mengubah status ke `selesai`. Gagal atau belum pasti mengembalikannya ke `menunggu_aksi`, dan pengguna memutuskan lagi dengan pratinjau baru.
5. Status `mengirim` yang lebih dari 60 detik berarti servernya mati. Sesi ditandai belum pasti dan tidak dikirim ulang.
6. Log hanya menampilkan nomor yang disamarkan, misalnya `62812****403`.

```text
POST https://api.fonnte.com/send
Authorization: <FONNTE_TOKEN>
target=62812xxxx&message=<pesan>&countryCode=62
```

- Pengirim Fonnte terpasang bila `FONNTE_TOKEN` terisi. Tanpa token, yang dipakai adalah pengirim tiruan, yang tidak mengirim apa pun dan ditandai "simulasi" di layar dan log.
- Pesan memakai templat tetap berisi tautan laporan. Pengguna tidak bisa menulis isi bebas, dan nama tempat dari pengguna tidak ikut dikirim. Nama penerima dibatasi 40 karakter dan hanya berisi huruf, angka, spasi, titik, tanda petik, tanda hubung, dan kurung. Titik selalu diikuti spasi, supaya nama tidak menjadi tautan.
- Hanya nomor ponsel Indonesia yang diterima.
- Alamat di tautan berasal dari `ALAMAT_PUBLIK`, bukan dari permintaan, karena isinya bisa dipalsukan.
- Nomor yang ditinggalkan dihapus setelah 15 menit, saat ada pratinjau baru atau panggilan `/sehat`.
- **Jangan mencoba ulang otomatis** setelah _timeout_, karena pesan mungkin sudah terkirim. Tampilkan "Status belum pasti", dan biarkan pengguna yang memutuskan.
- Balasan Fonnte diperiksa dari field `status`, bukan hanya kode HTTP. `true` berarti pesan masuk antrean. `false` atau tidak tersambung berarti gagal. Selain itu dianggap belum pasti.

---

## 13. Keamanan, privasi, dan kuota

| Risiko                          | Penanganan                                                                                                                                                                               |
| ------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Nomor tim dipakai mengirim spam | Satu pengiriman berhasil per sesi, 3 percobaan per pengunjung per hari, 50 total per hari (awal). `WA_MODE=daftar_izin` membatasi ke nomor tim bila disalahgunakan                       |
| Kuota Gemini habis              | 5 analisis per pengunjung per hari, 30 per IP, 300 total (awal). Setelah batas total tercapai, pakai rencana bawaan, bukan menolak                                                       |
| Banyak orang berbagi IP kampus  | Pengunjung dikenali dari id acak di browser. Batas per IP dibuat lebih longgar                                                                                                           |
| Instruksi jahat di brief        | Brief maksimal 500 karakter dan diperlakukan sebagai data. LLM tidak punya akses ke _tool_ aksi keluar                                                                                   |
| Sesi orang lain dibuka          | Token sesi 32 byte, hanya _hash_-nya yang disimpan                                                                                                                                       |
| Kunci bocor di repo publik      | Semua rahasia di _environment variable_. Commit hanya `.env.example`. Aktifkan _secret scanning_ GitHub                                                                                  |
| Data pribadi masuk ke LLM       | Nomor dan nama penerima tidak pernah dikirim ke Gemini. Isi kuota gratis dapat dipakai Google untuk meningkatkan produknya, jadi beri petunjuk "jangan tulis data pribadi" di form brief |

- IP dan id pengunjung disimpan sebagai HMAC dengan `SECRET_KEY`.
- CORS hanya mengizinkan domain Vercel milik tim dan `localhost`.
- Akun demo memakai satu akun dari _environment variable_ dengan kuota 30 analisis per hari. Semua fitur tetap bisa dipakai tanpa login.
- _Dump_ database turunan OSM tidak dimasukkan ke repo.

---

## 14. Penanganan kegagalan

| Kejadian                            | Perilaku                                                                                                    |
| ----------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| Gemini lambat atau gagal            | Pindah model, lalu rencana bawaan (bagian 8.5)                                                              |
| _Tool_ analisis gagal               | Ulangi sekali. Kalau tetap gagal, sesi `gagal` dengan tombol "Coba lagi" yang melanjutkan dari _checkpoint_ |
| Database terputus                   | _Pool_ menyambung ulang. `/sehat` membalas 503                                                              |
| Server _restart_ di tengah analisis | Saat menyala, sesi `menganalisis` atau `membuat_laporan` dilanjutkan dari _checkpoint_                      |
| Server _restart_ saat `mengirim`    | Tidak dilanjutkan otomatis. Ditandai "Status belum pasti"                                                   |
| PDF gagal                           | Hasil tetap tampil di layar, dengan tombol buat ulang                                                       |
| WhatsApp gagal                      | Tampilkan alasannya dan tombol unduh PDF                                                                    |
| SSE terputus                        | Sambung ulang dengan `Last-Event-ID`                                                                        |

Semua _tool_ analisis hanya membaca data, jadi aman diulang.

**Anggaran waktu (target ≤ 45 detik dari Jalankan sampai hasil):** loop LLM dan _tool_ 25 detik, _tool_ yang belum dipanggil 5 detik, penjelasan 8 detik, omzet 2 detik, cadangan 5 detik.

---

## 15. Pengujian

| Tingkat | Alat               | Cakupan                                                                                            |
| ------- | ------------------ | -------------------------------------------------------------------------------------------------- |
| Unit    | pytest             | `inti/`: bobot, Faktor Kompetitor, Huff, label, parser brief                                       |
| Data    | pytest + database  | Total penduduk grid = total Dukcapil (±1%), satu objek satu Faktor, ketiga status ada, nilai 0–100 |
| Graf    | pytest, LLM tiruan | Tiga gerbang berhenti, tidak ada efek samping sebelum persetujuan                                  |
| E2E     | Playwright         | Skenario demo PRD bagian 13, dengan LLM hidup dan mati                                             |

### Syarat terima PRD

| PRD        | Uji                                                                                                                                        |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| F1         | Brief tanpa jenis → `BRIEF_KURANG`. "Laundry" → `JENIS_TIDAK_DIDUKUNG`. Dramaga → `DI_LUAR_WILAYAH`. Badan sungai → `LAHAN_TIDAK_LAYAK`    |
| F2         | "Target mahasiswa" dan "target keluarga, buka malam" memberi bobot berbeda. Sebelum Jalankan, tidak ada `tool_mulai` untuk _tool_ analisis |
| F3         | Setiap angka di `PanelSkor` ada di kejadian `tool_selesai`. Alternatif berada di dalam kota, skornya lebih tinggi, dan tidak `tidak_layak` |
| F4         | Modal Rp30 juta dan Rp300 juta memberi rentang berbeda. Laporan ditolak 409 sebelum asumsi disetujui                                       |
| F5         | Batal → 0 panggilan Fonnte. Klik Kirim dua kali → tepat 1 panggilan. Baris penerima terhapus                                               |
| Stabilitas | Alur demo lulus 5 kali berturut-turut di URL produksi, sekali lagi dengan `LLM_MODE=mati`                                                  |

### Uji validasi skor

`npm run validasi` ([etl/validasi.py](../etl/validasi.py)) menjalankan rancangan PRD 9.3: _leave-one-out_, pembanding per kecamatan 5:1, pembagian 70/30 dengan _seed_ tetap, AUC, dan _bootstrap_ 95% (2.000 ulangan). Data uji hanya dibuka sekali.

Hasil _ablation_ wajib memuat baris **"tanpa Faktor Kompetitor"** di samping skor penuh. Alasannya ada di bagian 18.

---

## 16. Deployment

| Bagian    | Tempat             | Catatan                                                                                                                                                                              |
| --------- | ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Frontend  | Vercel             | _Root directory_ `frontend/`                                                                                                                                                         |
| Backend   | Vercel (Container) | Dockerfile dengan Pango untuk WeasyPrint, bisa lebih dari satu _instance_                                                                                                            |
| Database  | Supabase           | Pakai _session pooler_, bukan _transaction pooler_                                                                                                                                   |
| Cek rutin | GitHub Actions     | `pantau.yml` memanggil `/sehat` tiap 3 jam. `/sehat` menjalankan kueri, sehingga proyek Supabase gratis tidak dianggap menganggur. Tidak dibuat lebih sering supaya hemat CPU Vercel |

Cukup satu _worker_ per _instance_. Hak mengerjakan sesi dicatat di database, jadi dua _instance_ tidak mengerjakan sesi yang sama.

```text
# backend
DATABASE_URL=            SECRET_KEY=              CORS_ORIGINS=
GEMINI_API_KEY=          LLM_MODEL_UTAMA=gemini-3.8-flash          KUOTA_AI=300
LLM_MODEL_CADANGAN=gemini-3.5-flash-lite          LLM_MODE=hidup
FONNTE_TOKEN=            WA_MODE=terbuka          WA_DAFTAR_IZIN=
KUOTA_KIRIM_PENGUNJUNG=3 KUOTA_KIRIM_TOTAL=50     ALAMAT_PUBLIK=
DEMO_USER=               DEMO_PASSWORD_HASH=
# frontend
NEXT_PUBLIC_API_URL=     NEXT_PUBLIC_MAP_STYLE=https://tiles.openfreemap.org/styles/liberty
```

**CI (GitHub Actions):** _lint_, cek tipe, pytest, vitest, dan _build_ di setiap _pull request_.

**Pembekuan 6 Januari:** beri tag `lomba-final`, matikan _auto-deploy_ di Vercel, simpan cadangan database, dan pastikan video direkam dari commit yang sama. Setelah itu, `LLM_MODE`, `WA_MODE`, dan kuota sebaiknya hanya disentuh untuk perawatan. Tanyakan ke panitia kalau ragu apakah suatu perubahan diperbolehkan.

---

## 17. Urutan pengerjaan

Kontrak API dan bentuk JSON di bagian 8–10 disepakati lebih dulu. Dengan begitu frontend bisa mulai memakai data tiruan.

| Tanggal      | Backend & data             | Agen AI                                 | Frontend                               | Dokumen & QA                         |
| ------------ | -------------------------- | --------------------------------------- | -------------------------------------- | ------------------------------------ |
| 23–24 Des    | Repo, skema, ETL 01–02     | Kerangka graf dengan 3 gerbang          | Kerangka halaman, peta, data tiruan    | Daftar lomba, cek OSM satu kecamatan |
| 25–26 Des    | ETL 03–07                  | `brief.py`, `rencana.py`, parser aturan | `FormBrief`, `KartuRencana`, `LogTool` | CSV kampus/sekolah, sampel validasi  |
| 27–28 Des    | _Tool_ analisis, `/blok`   | Loop _function calling_, SSE            | `PanelSkor`, alternatif, Peta Blok     | Uji F1–F3, README                    |
| 29–30 Des    | Huff, PDF                  | Gerbang asumsi, model cadangan          | `KartuAsumsi`, templat laporan         | Uji F4, draf proposal                |
| 31 Des–1 Jan | Kuota, uji validasi        | WhatsApp, gerbang aksi                  | `KartuAksi`, tampilan ponsel           | Uji F5, survei harga                 |
| 2–4 Jan      | Perbaikan, **rilis 4 Jan** | Uji `LLM_MODE=mati`                     | Perapian, poster                       | E2E 5 kali berturut-turut            |
| 5–6 Jan      | Pembekuan                  | Cadangan                                | Poster final                           | Video, proposal, pengumpulan         |

**Rilis ke Vercel sejak awal** walaupun masih kosong, supaya masalah _deploy_ tidak muncul di hari terakhir.

**Kalau terlambat, pangkas dengan urutan ini:** lapisan Jenis Usaha terbaik → akun demo → kedai makanan. Tiga gerbang, log _tool call_, dan rencana bawaan tidak boleh dipangkas.

---

## 18. Catatan implementasi dan hal terbuka

### Perilaku PRD yang perlu dipantau

Spec ini mengikuti rumus PRD v1.2. Perhitungan awal dengan data OSM 23 Desember menunjukkan dua hal yang perlu diperiksa ulang setelah ETL selesai. Batas kota masih diperkirakan dari sebaran objek, jadi angkanya berupa rentang.

| Temuan                                                                                        | Akibat                                                                                       | Cara menangani di kode                                                                                                                                                                                         |
| --------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 47–66% sel tidak punya coffee shop dalam 500 m, dan 76–89% coffee shop berada di atas P2 = 80 | Faktor Kompetitor bisa memberi kawasan kafe nilai lebih rendah (20) daripada sel kosong (40) | Sudah ditangani 26 Desember: persentil hanya dihitung antar-sel yang berkompetitor. P1, P2, nilai sel kosong (40), dan nilai jenuh (20) disimpan di `tm.parameter` dan tetap ditinjau saat kalibrasi 2 Januari |
| Kepadatan coffee shop saja sudah menghasilkan AUC 0,92–0,95 terhadap sel tanpa coffee shop    | AUC skor penuh tidak bisa dibaca sebagai bukti untuk Faktor lain                             | Laporkan juga AUC tanpa Faktor Kompetitor                                                                                                                                                                      |
| Data uji 30% dari 30 toko hanya 9 toko                                                        | AUC perlu sekitar 0,71 agar batas bawah selang kepercayaan > 0,5                             | Kumpulkan sampel lebih dari 30 kalau waktu memungkinkan                                                                                                                                                        |
| Skor dua Jenis Usaha memakai bobot berbeda                                                    | Selisih kecil di Peta Blok kurang bermakna                                                   | Aturan "setara" < 5 poin, dan kartu Blok juga menampilkan Peringkat Kota                                                                                                                                       |

### Nilai yang masih harus diputuskan

| Nilai                                           | Usulan awal                    | Penanggung jawab | Batas  |
| ----------------------------------------------- | ------------------------------ | ---------------- | ------ |
| Pengeluaran makanan dan minuman jadi per kapita | Belum ada, ambil dari BPS      | Backend & data   | 28 Des |
| Porsi belanja dan porsi Populasi Siang          | 10% / 40% dan 30%              | Backend & data   | 30 Des |
| Ambang modal dan nilai A                        | Ambang PRD, 0,6 / 1,0 / 1,6    | Dokumen & QA     | 1 Jan  |
| Ambang Status Lahan dan lebar _buffer_          | 50% / 10%, 10 m / 3 m / 6 m    | Backend & data   | 28 Des |
| P1 dan P2                                       | 60 / 80                        | Backend & data   | 2 Jan  |
| Batas kuota                                     | 5 / 30 / 300 analisis per hari | Agen AI          | 1 Jan  |
| Nama anggota per peran                          | —                              | Ketua tim        | 23 Des |

### Yang sudah diuji

Fungsi di bagian 6.3, 6.4, dan 7 sudah dijalankan. `sesuaikan_bobot` diuji dengan 40.000 usulan acak, dan totalnya selalu 100 dalam batas ±10. Pola tiga gerbang diuji di LangGraph 1.3.6 dengan penyimpanan memori: analisis tidak berjalan sebelum Persetujuan Rencana, dan pilihan Batal tidak memicu pengiriman. Sambungan ke Supabase, Gemini, dan Fonnte **belum** diuji.
