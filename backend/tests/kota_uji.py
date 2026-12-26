"""Isi database tes: tiga Blok berjejer dari barat ke timur, dengan sungai di Blok kedua."""

import json
from pathlib import Path

import psycopg
from psycopg.types.json import Jsonb

# Sudut barat daya dalam meter (EPSG:32748). Setiap Blok 250 m x 250 m.
PARAMETER = json.loads(
    (Path(__file__).parents[2] / "etl/manual/parameter.json").read_text(encoding="utf-8")
)

X, Y = 699_000.0, 9_270_000.0

ISI = f"""
truncate tm.kelurahan, tm.sel, tm.objek, tm.parameter, tm.lahan_non_usaha,
  tm.tempat, tm.sesi, tm.kuota, tm.saingan_sel, tm.laporan
  restart identity cascade;
insert into tm.kelurahan (kode, nama, kecamatan, penduduk, geom)
  values ('01', 'Babakan', 'Bogor Tengah', 100, st_multi(st_transform(
    st_makeenvelope({X}, {Y}, {X} + 750, {Y} + 250, 32748), 4326)));
insert into tm.sel (kode, geom, pusat, luas_m2, kelurahan_id, status_lahan, penyebab)
  select kode,
         st_multi(st_transform(
           st_makeenvelope({X} + dx, {Y}, {X} + dx + 250, {Y} + 250, 32748), 4326)),
         st_setsrid(st_makepoint({X} + dx + 125, {Y} + 125), 32748), 62500, 1, status, penyebab
  from (values ('A1', 0, 'layak', '{{}}'::text[]),
               ('B1', 250, 'bersyarat', '{{sungai atau badan air}}'),
               ('C1', 500, 'tidak_layak', '{{makam}}')) as b (kode, dx, status, penyebab);
-- Sungai selebar 40 m di tengah Blok B1, dan makam yang menutup 80% Blok C1.
insert into tm.lahan_non_usaha (jenis, geom) values
  ('sungai atau badan air',
   st_multi(st_makeenvelope({X} + 355, {Y}, {X} + 395, {Y} + 250, 32748))),
  ('makam', st_multi(st_makeenvelope({X} + 550, {Y}, {X} + 750, {Y} + 250, 32748)));
insert into tm.skor_dasar (sel_id, jenis_usaha, skor, peringkat_kota)
  values (1, 'coffee_shop', 74.4, 90), (1, 'kedai_makanan', 58, 60),
         (2, 'coffee_shop', 60, 50), (2, 'kedai_makanan', 64.9, 70);
insert into tm.objek (osm_id, faktor, subtipe, jenis_usaha, nama, orang, estimasi, sumber, geom)
  values ('node/1', 'kompetitor', 'kafe', 'coffee_shop', 'Kopi A', null, false, 'OSM',
          st_setsrid(st_makepoint({X} + 100, {Y} + 100), 32748)),
         ('node/2', 'aktivitas', 'kampus', null, 'Kampus A', 5000, true, 'PDDikti',
          st_setsrid(st_makepoint({X} + 300, {Y} + 100), 32748)),
         ('way/1', 'akses', 'jalan_utama', null, 'Jalan Pajajaran', null, false, 'OSM',
          st_setsrid(st_makeline(st_makepoint({X}, {Y} + 25), st_makepoint({X} + 750, {Y} + 25)),
                     32748)),
         ('node/3', 'akses', 'halte', null, 'Halte', null, false, 'OSM',
          st_setsrid(st_makepoint({X} + 125, {Y} + 25), 32748));
-- Blok A1 unggul di semua Faktor kecuali Penduduk.
insert into tm.faktor_sel (jenis_usaha, radius_m, faktor, sel_id, nilai_mentah, nilai)
  select j, r, f, s,
         case f when 'aktivitas' then 5000 when 'penduduk' then 100 else s end,
         case when (f = 'penduduk') = (s = 1) then 20 else 80 end
  from unnest(array['coffee_shop', 'kedai_makanan']) j,
       unnest(array[500, 1000, 1500, 2000]) r,
       unnest(array['aktivitas', 'kompetitor', 'penduduk', 'daya_beli', 'akses', 'magnet']) f,
       unnest(array[1, 2]) s;
update tm.sel set penduduk = 50 where id in (1, 2);
update tm.sel set populasi_siang = 5000 where id = 2;
insert into tm.saingan_sel (jenis_usaha, lambda, sel_id, jumlah)
  select j, l, s, 3e-5 / s
  from unnest(array['coffee_shop', 'kedai_makanan']) j,
       unnest(array[1.5, 2.0, 2.5]) l, unnest(array[1, 2, 3]) s;
insert into tm.tempat (nama, jenis, wilayah, geom)
  select nama, jenis, 'Babakan', st_transform(
    st_setsrid(st_makepoint({X} + dx, {Y} + 50), 32748), 4326)
  from (values ('Jalan Pajajaran', 'jalan', 10), ('Universitas Pakuan', 'kampus', 200),
               ('Stasiun Bogor', 'stasiun', 240)) as t (nama, jenis, dx);
"""

KOSONGKAN = """
truncate tm.kelurahan, tm.sel, tm.objek, tm.parameter, tm.lahan_non_usaha,
  tm.tempat, tm.sesi, tm.kuota, tm.saingan_sel, tm.laporan
  restart identity cascade
"""


def isi_kota(koneksi: psycopg.Connection) -> None:
    koneksi.execute(ISI.encode())
    koneksi.execute("insert into tm.parameter (isi, aktif) values (%s, true)", (Jsonb(PARAMETER),))


def lokasi(koneksi: psycopg.Connection, dx: float, dy: float = 125) -> dict[str, float]:
    """Koordinat lintang-bujur untuk titik (dx, dy) meter dari sudut barat daya kota."""
    baris = koneksi.execute(
        "select st_y(p), st_x(p) from st_transform("
        "st_setsrid(st_makepoint(%s, %s), 32748), 4326) p",
        (X + dx, Y + dy),
    ).fetchone()
    assert baris is not None
    return {"lat": baris[0], "lon": baris[1]}
