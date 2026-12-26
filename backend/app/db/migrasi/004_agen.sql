alter table tm.sesi
  add column titik_nama text not null default '',
  add column rencana jsonb,
  -- Status sebelum gagal, supaya "Coba lagi" bisa melanjutkan dari sana.
  add column gagal_dari text,
  -- Hak satu server untuk mengerjakan sesi ini. Gugur sendiri bila servernya mati.
  add column pekerja uuid,
  add column pekerja_sampai timestamptz;

-- Log tool call sekaligus sumber aliran kejadian ke browser.
create table tm.kejadian (
  id bigint generated always as identity primary key,
  sesi_id uuid not null references tm.sesi on delete cascade,
  tipe text not null,
  isi jsonb not null,
  dibuat timestamptz not null default now()
);
create index on tm.kejadian (sesi_id, id);

-- Jejak keputusan pengguna. Setiap gerbang hanya bisa diputuskan sekali.
create table tm.persetujuan (
  sesi_id uuid not null references tm.sesi on delete cascade,
  gerbang text not null check (gerbang in ('rencana', 'asumsi', 'aksi')),
  keputusan text not null,
  isi jsonb,
  dibuat timestamptz not null default now(),
  primary key (sesi_id, gerbang)
);
