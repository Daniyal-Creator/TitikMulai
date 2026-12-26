"""Batas Wilayah Layanan, grid Blok 250 m, dan pembagian Penduduk ke Blok."""

import csv
from pathlib import Path
from typing import Any

import geopandas as gpd
import numpy as np
import pandas as pd
from shapely import make_valid
from shapely.geometry import LineString, MultiPolygon, Polygon, box
from shapely.ops import polygonize, unary_union

WGS84 = 4326
METER = 32748
UKURAN_M = 250
PENDUDUK_CSV = Path(__file__).parent / "manual" / "penduduk_kelurahan.csv"


def jadi_multipolygon(geom: Any) -> MultiPolygon:
    """Ambil bagian poligonnya saja, karena irisan bisa menyisakan garis atau titik."""
    if isinstance(geom, Polygon):
        return MultiPolygon([geom])
    bagian: list[Polygon] = []
    for g in getattr(geom, "geoms", []):
        bagian.extend(jadi_multipolygon(g).geoms)
    return MultiPolygon(bagian)


def poligon_relasi(relasi: dict[str, Any]) -> MultiPolygon:
    """Rangkai anggota way sebuah relasi OSM menjadi poligon."""

    def area(peran: set[str]) -> Any:
        garis = [
            LineString([(p["lon"], p["lat"]) for p in a["geometry"]])
            for a in relasi["members"]
            if a["type"] == "way" and a.get("role", "") in peran and len(a.get("geometry", [])) > 1
        ]
        return unary_union(list(polygonize(unary_union(garis)))) if garis else Polygon()

    return jadi_multipolygon(make_valid(area({"outer", ""}).difference(area({"inner"}))))


def baca_kelurahan(batas: list[dict[str, Any]]) -> gpd.GeoDataFrame:
    """Gabungkan poligon kelurahan OSM dengan jumlah Penduduk menurut kode Kemendagri."""
    with PENDUDUK_CSV.open(encoding="utf-8") as f:
        penduduk = {b["kode"]: b for b in csv.DictReader(f)}
    poligon = {
        r["tags"]["ref:kemendagri"]: poligon_relasi(r)
        for r in batas
        if r["tags"].get("admin_level") == "7"
    }
    if poligon.keys() != penduduk.keys():
        beda = sorted(poligon.keys() ^ penduduk.keys())
        raise ValueError(f"Kode kelurahan di OSM dan data Penduduk tidak sama: {beda}")
    baris = [
        {
            "kode": kode,
            "nama": b["kelurahan"],
            "kecamatan": b["kecamatan"],
            "penduduk": int(b["penduduk"]),
            "geometry": poligon[kode],
        }
        for kode, b in sorted(penduduk.items())
    ]
    return gpd.GeoDataFrame(baris, crs=WGS84).to_crs(METER)


def huruf_kolom(n: int) -> str:
    """0 menjadi A, 25 menjadi Z, 26 menjadi AA."""
    hasil = ""
    n += 1
    while n:
        n, sisa = divmod(n - 1, 26)
        hasil = chr(65 + sisa) + hasil
    return hasil


def buat_blok(kelurahan: gpd.GeoDataFrame) -> gpd.GeoDataFrame:
    """Buat Blok yang menutup seluruh kota, lengkap dengan kelurahan dan Penduduk-nya.

    Kolom dihitung dari barat dan baris dari utara. Penduduk dibagi menurut luas irisan,
    jadi jumlahnya sama dengan jumlah Penduduk kelurahan.
    """
    # Menutup celah tipis antarkelurahan supaya tidak ada Titik tanpa Blok.
    kota = kelurahan.union_all().buffer(1).buffer(-1)
    kiri, bawah, kanan, atas = kota.bounds
    x0 = np.floor(kiri / UKURAN_M) * UKURAN_M
    y0 = np.ceil(atas / UKURAN_M) * UKURAN_M
    kotak = [
        {
            "kode": f"{huruf_kolom(i)}{j + 1}",
            "geometry": box(x, y - UKURAN_M, x + UKURAN_M, y),
        }
        for i, x in enumerate(np.arange(x0, kanan, UKURAN_M))
        for j, y in enumerate(np.arange(y0, bawah, -UKURAN_M))
    ]
    blok = gpd.GeoDataFrame(kotak, crs=kelurahan.crs)
    blok = blok[blok.intersects(kota)].copy()
    blok["geometry"] = blok.intersection(kota).map(jadi_multipolygon)
    # Serpihan di bawah 1 m² hanya sisa pembulatan garis batas.
    blok = blok[blok.area >= 1].reset_index(drop=True)
    blok["luas_m2"] = blok.area

    irisan = gpd.overlay(
        blok[["kode", "geometry"]],
        kelurahan.rename(columns={"kode": "kode_kelurahan"})[
            ["kode_kelurahan", "penduduk", "geometry"]
        ],
        how="intersection",
        keep_geom_type=True,
    )
    irisan["luas"] = irisan.area
    luas_kelurahan = irisan.groupby("kode_kelurahan")["luas"].transform("sum")
    irisan["orang"] = irisan["penduduk"] * irisan["luas"] / luas_kelurahan
    per_blok = irisan.groupby("kode")["orang"].sum()
    terluas = irisan.sort_values("luas").drop_duplicates("kode", keep="last")
    blok["penduduk"] = blok["kode"].map(per_blok).fillna(0.0)
    blok["kode_kelurahan"] = blok["kode"].map(
        pd.Series(terluas["kode_kelurahan"].values, index=terluas["kode"])
    )
    if blok["kode_kelurahan"].isna().any():
        raise ValueError("Ada Blok yang tidak masuk kelurahan mana pun.")
    blok["pusat"] = blok.representative_point()
    return blok
