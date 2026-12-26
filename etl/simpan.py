"""Menulis hasil ETL ke database."""

from typing import Any

import geopandas as gpd
import pandas as pd
import psycopg
from psycopg.types.json import Jsonb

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
            "insert into tm.sel (kode, geom, pusat, luas_m2, kelurahan_id, penduduk, "
            "porsi_non_usaha, status_lahan, penyebab, populasi_siang) "
            "select %s, st_geomfromwkb(%s, 4326), st_geomfromwkb(%s, 32748), %s, id, "
            "%s, %s, %s, %s, %s from tm.kelurahan where kode = %s",
            [
                (
                    b.kode,
                    geom.wkb,
                    b.pusat.wkb,
                    b.luas_m2,
                    b.penduduk,
                    b.porsi_non_usaha,
                    b.status_lahan,
                    b.penyebab,
                    b.populasi_siang,
                    b.kode_kelurahan,
                )
                for b, geom in zip(blok.itertuples(), blok.geometry.to_crs(WGS84), strict=True)
            ],
        )


def simpan_objek(
    koneksi: psycopg.Connection, objek: gpd.GeoDataFrame, lahan: gpd.GeoDataFrame
) -> None:
    koneksi.execute("truncate tm.objek, tm.lahan_non_usaha restart identity")
    kolom = ["osm_id", "faktor", "subtipe", "jenis_usaha", "nama", "orang", "estimasi", "sumber"]
    with koneksi.cursor() as kursor:
        with kursor.copy(f"copy tm.objek ({', '.join(kolom)}, geom) from stdin") as salin:
            bersih = (
                objek[kolom].astype(object).where(objek[kolom].notna() & (objek[kolom] != ""), None)
            )
            for nilai, geom in zip(
                bersih.itertuples(index=False), objek.geometry.to_wkb(hex=True), strict=True
            ):
                salin.write_row((*nilai, f"SRID=32748;{geom}"))
        kursor.executemany(
            # Dipecah kecil-kecil supaya indeks bisa langsung menemukan bagian yang dekat.
            "insert into tm.lahan_non_usaha (jenis, geom) "
            "select %s, st_multi(st_subdivide(st_geomfromwkb(%s, 32748), 64))",
            [(baris.jenis, baris.geometry.wkb) for baris in lahan.itertuples()],
        )


def simpan_tempat(koneksi: psycopg.Connection, tempat: gpd.GeoDataFrame) -> None:
    koneksi.execute("truncate tm.tempat restart identity")
    with (
        koneksi.cursor() as kursor,
        kursor.copy("copy tm.tempat (nama, jenis, wilayah, geom) from stdin") as salin,
    ):
        for t, geom in zip(
            tempat.itertuples(), tempat.geometry.to_crs(WGS84).to_wkb(hex=True), strict=True
        ):
            salin.write_row((t.nama, t.jenis, t.wilayah, f"SRID=4326;{geom}"))


def simpan_faktor(
    koneksi: psycopg.Connection, faktor: pd.DataFrame, skor: pd.DataFrame, saingan: pd.DataFrame
) -> None:
    koneksi.execute("truncate tm.faktor_sel, tm.skor_dasar, tm.saingan_sel")
    id_blok: dict[str, int] = dict(koneksi.execute("select kode, id from tm.sel").fetchall())
    for tabel, data in (
        ("tm.faktor_sel", faktor),
        ("tm.skor_dasar", skor),
        ("tm.saingan_sel", saingan),
    ):
        data = data.assign(sel_id=data["kode"].map(id_blok)).drop(columns="kode")
        with (
            koneksi.cursor() as kursor,
            kursor.copy(f"copy {tabel} ({', '.join(data.columns)}) from stdin") as salin,
        ):
            for baris in data.astype(object).itertuples(index=False):
                salin.write_row(tuple(baris))


def simpan_parameter(koneksi: psycopg.Connection, isi: dict[str, Any]) -> None:
    """Buat versi baru hanya bila isinya berubah, supaya sesi lama tetap bisa ditelusuri."""
    aktif = koneksi.execute("select isi from tm.parameter where aktif").fetchone()
    if aktif and aktif[0] == isi:
        return
    koneksi.execute("update tm.parameter set aktif = false where aktif")
    koneksi.execute("insert into tm.parameter (isi, aktif) values (%s, true)", (Jsonb(isi),))
