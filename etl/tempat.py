"""Nama tempat dan jalan di dalam kota untuk pencarian alamat."""

from typing import Any

import geopandas as gpd
import pandas as pd
from shapely.geometry import Point

from etl.batas_grid import METER, WGS84
from etl.objek import geometri, petakan


def _titik(elemen: dict[str, Any]) -> Point:
    if "center" in elemen:
        return Point(elemen["center"]["lon"], elemen["center"]["lat"])
    # Untuk jalan, titiknya selalu berada di badan jalan itu sendiri.
    return geometri(elemen).representative_point()


def _nama(tag: dict[str, str]) -> str:
    nama = tag.get("name", "").strip()
    # OSM menulis stasiun hanya dengan nama kotanya, misalnya "Bogor".
    if tag.get("railway") == "station" and not nama.lower().startswith("stasiun"):
        return f"Stasiun {nama}"
    return nama


def buat_tempat(
    kelompok: dict[str, list[dict[str, Any]]], kelurahan: gpd.GeoDataFrame
) -> gpd.GeoDataFrame:
    """Kolom: nama, jenis, wilayah, geometry. Nama yang sama di satu kelurahan digabung."""
    baris = [
        {
            "nama": nama,
            "jenis": hasil[1] if (hasil := petakan(e["tags"])) else jenis,
            "geometry": _titik(e),
        }
        for jenis, elemen in kelompok.items()
        for e in elemen
        if len(nama := _nama(e["tags"])) > 2
    ]
    data = gpd.GeoDataFrame(baris, crs=WGS84).to_crs(METER)
    wilayah = kelurahan[["nama", "geometry"]].rename(columns={"nama": "wilayah"})
    data = data.sjoin(wilayah, predicate="within").drop(columns="index_right")
    pusat = gpd.GeoDataFrame(
        {
            "nama": "Kelurahan " + kelurahan["nama"],
            "jenis": "kelurahan",
            "wilayah": kelurahan["kecamatan"],
        },
        geometry=kelurahan.representative_point(),
        crs=METER,
    )
    semua = pd.concat([pusat, data], ignore_index=True)
    kunci = semua["nama"].str.lower() + "|" + semua["wilayah"]
    return gpd.GeoDataFrame(semua[~kunci.duplicated()], geometry="geometry", crs=METER)
