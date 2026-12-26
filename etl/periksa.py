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
    "ketiga Status Lahan ada": "select count(distinct status_lahan) = 3 from tm.sel",
    "Blok yang tidak layak atau bersyarat punya penyebab": (
        "select bool_and((status_lahan = 'layak') = (penyebab = '{}')) from tm.sel"
    ),
    # 6 Faktor x 4 radius x 2 Jenis Usaha.
    "setiap Blok yang dinilai punya semua nilai Faktor": (
        "select bool_and(jumlah = case when status_lahan = 'tidak_layak' then 0 "
        "else 48 end) "
        "from (select status_lahan, count(faktor) jumlah from tm.sel "
        "left join tm.faktor_sel on sel_id = id group by id) b"
    ),
    "hanya Blok yang dinilai punya skor untuk kedua Jenis Usaha": (
        "select bool_and(jumlah = case when status_lahan = 'tidak_layak' then 0 "
        "else 2 end) from (select status_lahan, count(jenis_usaha) jumlah "
        "from tm.sel left join tm.skor_dasar on sel_id = id group by id) b"
    ),
    "setiap kelurahan punya tempat yang bisa dicari": (
        "select count(distinct wilayah) >= 68 from tm.tempat where jenis <> 'kelurahan'"
    ),
    "setiap Blok punya tarikan saingan untuk model Huff": (
        "select count(*) = 6 * (select count(*) from tm.sel) from tm.saingan_sel where jumlah > 0"
    ),
    "Populasi Siang di Blok tidak melebihi sumbernya": (
        "select sum(populasi_siang::float8) between 1 and "
        "(select sum(orang::float8) from tm.objek where faktor = 'aktivitas') from tm.sel"
    ),
    "setiap Faktor punya objek": "select count(distinct faktor) = 5 from tm.objek",
    "semua jumlah orang punya sumber dan bertanda estimasi": (
        "select bool_and(estimasi and orang > 0 and sumber <> '') "
        "from tm.objek where faktor = 'aktivitas'"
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
