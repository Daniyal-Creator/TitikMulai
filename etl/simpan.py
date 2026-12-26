"""Menulis hasil ETL ke database."""

import geopandas as gpd
import psycopg

from etl.batas_grid import WGS84


def simpan_blok(
    koneksi: psycopg.Connection, kelurahan: gpd.GeoDataFrame, blok: gpd.GeoDataFrame
) -> None:
    """Ganti seluruh kelurahan dan Blok. Pemanggil yang menentukan batas transaksinya."""
    koneksi.execute("truncate tm.kelurahan, tm.sel restart identity cascade")
    with koneksi.cursor() as kursor:
        kursor.executemany(
            "insert into tm.kelurahan (kode, nama, kecamatan, penduduk, geom) "
            "values (%s, %s, %s, %s, st_geomfromwkb(%s, 4326))",
            [
                (k.kode, k.nama, k.kecamatan, k.penduduk, k.geometry.wkb)
                for k in kelurahan.to_crs(WGS84).itertuples()
            ],
        )
        kursor.executemany(
            "insert into tm.sel (kode, geom, pusat, luas_m2, kelurahan_id, penduduk) "
            "select %s, st_geomfromwkb(%s, 4326), st_geomfromwkb(%s, 32748), %s, id, %s "
            "from tm.kelurahan where kode = %s",
            [
                (b.kode, geom.wkb, b.pusat.wkb, b.luas_m2, b.penduduk, b.kode_kelurahan)
                for b, geom in zip(blok.itertuples(), blok.geometry.to_crs(WGS84), strict=True)
            ],
        )
