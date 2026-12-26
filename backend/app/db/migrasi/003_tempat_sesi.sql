-- Nama tempat dan jalan untuk pencarian, diisi ETL.
create table tm.tempat (
  id int generated always as identity primary key,
  nama text not null,
  jenis text not null,
  wilayah text not null,
  geom geometry(Point, 4326) not null
);
create index on tm.tempat using gin (lower(nama) gin_trgm_ops);

create table tm.sesi (
  id uuid primary key default gen_random_uuid(),
  token_hash text not null,
  status text not null check (status in (
    'menyusun_rencana', 'menunggu_rencana', 'menganalisis', 'menunggu_asumsi',
    'membuat_laporan', 'menunggu_aksi', 'mengirim', 'selesai', 'gagal'
  )),
  versi_parameter int not null references tm.parameter,
  brief_teks text not null,
  brief jsonb not null,
  titik geometry(Point, 4326) not null,
  blok text not null,
  hasil jsonb,
  dibuat timestamptz not null default now()
);
create index on tm.sesi (dibuat);
