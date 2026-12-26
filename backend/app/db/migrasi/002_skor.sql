alter table tm.sel
  add column porsi_non_usaha real not null default 0 check (porsi_non_usaha between 0 and 1),
  add column status_lahan text not null default 'layak'
    check (status_lahan in ('layak', 'bersyarat', 'tidak_layak')),
  add column penyebab text[] not null default '{}';

-- Satu objek hanya punya satu Faktor.
create table tm.objek (
  id int generated always as identity primary key,
  osm_id text unique not null,
  faktor text not null
    check (faktor in ('aktivitas', 'kompetitor', 'daya_beli', 'akses', 'magnet')),
  subtipe text not null,
  jenis_usaha text check (jenis_usaha in ('coffee_shop', 'kedai_makanan')),
  nama text,
  orang real,
  estimasi boolean not null default false,
  sumber text not null,
  geom geometry(Geometry, 32748) not null,
  check ((faktor = 'kompetitor') = (jenis_usaha is not null)),
  check ((faktor = 'aktivitas') = (orang is not null))
);
create index on tm.objek using gist (geom);

create table tm.lahan_non_usaha (
  id int generated always as identity primary key,
  jenis text not null,
  geom geometry(MultiPolygon, 32748) not null
);
create index on tm.lahan_non_usaha using gist (geom);

create table tm.parameter (
  versi int generated always as identity primary key,
  isi jsonb not null,
  aktif boolean not null default false,
  dibuat timestamptz not null default now()
);
create unique index satu_parameter_aktif on tm.parameter (aktif) where aktif;

-- Hanya berisi Blok yang dinilai. Faktor yang tidak bergantung radius ditulis di setiap radius.
create table tm.faktor_sel (
  jenis_usaha text not null,
  radius_m int not null,
  faktor text not null,
  sel_id int not null references tm.sel on delete cascade,
  nilai_mentah real not null,
  nilai real not null check (nilai between 0 and 100),
  primary key (jenis_usaha, radius_m, faktor, sel_id)
);

-- Skor dengan bobot standar dan radius bawaan, dipakai Peta Blok.
create table tm.skor_dasar (
  sel_id int not null references tm.sel on delete cascade,
  jenis_usaha text not null,
  skor real not null check (skor between 0 and 100),
  peringkat_kota int not null check (peringkat_kota between 0 and 100),
  primary key (sel_id, jenis_usaha)
);
