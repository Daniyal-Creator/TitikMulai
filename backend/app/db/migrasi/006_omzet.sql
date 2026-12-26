-- Mahasiswa, siswa, dan pekerja di dalam Blok, untuk calon pembeli.
alter table tm.sel add column populasi_siang real not null default 0 check (populasi_siang >= 0);

-- Jumlah tarikan semua kompetitor di setiap Blok, dihitung sekali saat ETL supaya
-- Estimasi Omzet tidak perlu mengukur jarak ke ribuan toko.
create table tm.saingan_sel (
  jenis_usaha text not null,
  lambda float8 not null,
  sel_id int not null references tm.sel on delete cascade,
  jumlah float8 not null check (jumlah >= 0),
  primary key (jenis_usaha, lambda, sel_id)
);
