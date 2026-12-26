-- Penerima Laporan yang sedang ditinjau. Barisnya dihapus tepat sebelum pesan dikirim, saat
-- dibatalkan, atau setelah kedaluwarsa. Isi `pesan` sama persis dengan yang dilihat pengguna.
create table tm.penerima_sementara (
  sesi_id uuid primary key references tm.sesi on delete cascade,
  pratinjau_id uuid not null default gen_random_uuid(),
  nomor text not null,
  pesan text not null,
  kedaluwarsa timestamptz not null
);
