-- PDF tidak disimpan. Isinya digambar ulang dari hasil sesi yang sudah terkunci saat dibuka,
-- lalu disimpan sementara oleh CDN.
create table tm.laporan (
  token text primary key,
  sesi_id uuid unique not null references tm.sesi on delete cascade,
  dibuat timestamptz not null default now()
);
