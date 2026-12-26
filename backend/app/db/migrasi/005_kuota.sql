-- Pemakaian per hari (waktu Jakarta). Kuncinya berupa HMAC, bukan IP atau id asli.
create table tm.kuota (
  kunci text not null,
  tanggal date not null,
  jumlah int not null,
  primary key (kunci, tanggal)
);
