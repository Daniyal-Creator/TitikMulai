-- Koordinat disimpan dalam EPSG:4326. Jarak dan luas dihitung di EPSG:32748 (meter).
create table tm.kelurahan (
  id int generated always as identity primary key,
  kode text unique not null,
  nama text not null,
  kecamatan text not null,
  penduduk int not null check (penduduk >= 0),
  geom geometry(MultiPolygon, 4326) not null
);
create index on tm.kelurahan using gist (geom);

-- Satu sel sama dengan satu Blok. Blok di tepi kota dipotong mengikuti batas kota.
create table tm.sel (
  id int generated always as identity primary key,
  kode text unique not null,
  geom geometry(MultiPolygon, 4326) not null,
  pusat geometry(Point, 32748) not null,
  luas_m2 real not null check (luas_m2 > 0),
  kelurahan_id int not null references tm.kelurahan,
  penduduk real not null default 0 check (penduduk >= 0)
);
create index on tm.sel using gist (geom);
create index on tm.sel using gist (pusat);
