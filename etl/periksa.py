"""Pemeriksaan hasil ETL. ETL dibatalkan bila ada yang tidak terpenuhi."""

import psycopg

# Setiap kueri mengembalikan satu nilai boolean.
PEMERIKSAAN = {
    "ada 68 kelurahan di 6 kecamatan": (
        "select count(*) = 68 and count(distinct kecamatan) = 6 from tm.kelurahan"
    ),
    "total Penduduk Blok sama dengan sumber (±1%)": (
        "select abs((select sum(penduduk::float8) from tm.sel) / sum(penduduk) - 1) <= 0.01 "
        "from tm.kelurahan"
    ),
    "Penduduk setiap kecamatan sama dengan sumber (±5%)": (
        "select bool_and(abs(s.jumlah / k.jumlah - 1) <= 0.05) "
        "from (select kecamatan, sum(penduduk) jumlah from tm.kelurahan group by 1) k "
        "join (select kecamatan, sum(sel.penduduk::float8) jumlah from tm.sel "
        "join tm.kelurahan on kelurahan.id = kelurahan_id group by 1) s using (kecamatan)"
    ),
    "Blok menutup seluruh kota (±0,1%)": (
        "select abs((select sum(luas_m2::float8) from tm.sel) "
        "/ st_area(st_transform(st_union(geom), 32748)) - 1) <= 0.001 from tm.kelurahan"
    ),
    "tidak ada Blok yang tumpang tindih": (
        "select not exists (select 1 from tm.sel a join tm.sel b on a.id < b.id "
        "and st_intersects(a.geom, b.geom) "
        "and st_area(st_transform(st_intersection(a.geom, b.geom), 32748)) > 5)"
    ),
}


def periksa(koneksi: psycopg.Connection) -> list[str]:
    """Kembalikan nama pemeriksaan yang gagal."""
    gagal = []
    for nama, kueri in PEMERIKSAAN.items():
        baris = koneksi.execute(kueri.encode()).fetchone()
        if not (baris and baris[0]):
            gagal.append(nama)
    return gagal
