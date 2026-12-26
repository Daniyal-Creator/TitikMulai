"""Status Lahan setiap Blok dari tutupan lahan OSM (PRD 9.4)."""

from typing import Any

import geopandas as gpd
import numpy as np
import pandas as pd

from etl.batas_grid import METER, WGS84, jadi_multipolygon
from etl.objek import baca_csv, geometri


def jenis_lahan(tag: dict[str, str]) -> str | None:
    """Jenis tutupan yang tidak bisa dipakai usaha, atau None."""
    if tag.get("natural") == "water" or "waterway" in tag:
        return "sungai atau badan air"
    if tag.get("landuse") == "cemetery" or tag.get("amenity") == "grave_yard":
        return "makam"
    if tag.get("railway") == "rail":
        return "rel kereta"
    if tag.get("landuse") == "military":
        return "kawasan tertutup"
    if tag.get("leisure") in {"park", "garden", "nature_reserve"} or tag.get("landuse") == "forest":
        return "taman atau hutan kota"
    return None


def buat_lahan(
    lahan: list[dict[str, Any]], poi: list[dict[str, Any]], buffer_m: dict[str, float]
) -> gpd.GeoDataFrame:
    """Satu MultiPolygon per jenis, sudah digabung supaya tumpang tindih tidak dihitung ganda."""
    tertutup = {b["osm_id"] for b in baca_csv("kawasan_tertutup.csv")}
    baris = [
        {"jenis": "kawasan tertutup", "tag": {}, "geometry": geometri(e)}
        for e in poi
        if f"{e['type']}/{e['id']}" in tertutup
    ]
    for e in lahan:
        if (jenis := jenis_lahan(e["tags"])) and e["type"] != "node":
            baris.append({"jenis": jenis, "tag": e["tags"], "geometry": geometri(e)})
    data = gpd.GeoDataFrame(baris, crs=WGS84).to_crs(METER)

    def lebar(tag: dict[str, str]) -> float:
        if tag.get("railway"):
            return buffer_m["rel"]
        return buffer_m["sungai"] if tag.get("waterway") == "river" else buffer_m["kali"]

    garis = data.geom_type == "LineString"
    # Garis yang bukan sungai atau rel hanyalah batas yang tidak tertutup, bukan luasan.
    data = data[~garis | data["tag"].map(lambda t: "waterway" in t or "railway" in t)]
    data["geometry"] = [
        g.buffer(lebar(t)) if g.geom_type == "LineString" else g.buffer(0)
        for g, t in zip(data.geometry, data["tag"], strict=True)
    ]
    gabung = data.dissolve("jenis").reset_index()[["jenis", "geometry"]]
    gabung["geometry"] = gabung.geometry.map(jadi_multipolygon)
    return gabung


def beri_status(
    blok: gpd.GeoDataFrame,
    lahan: gpd.GeoDataFrame,
    bersejarah: gpd.GeoSeries,
    jalan_utama: gpd.GeoSeries,
    aturan: dict[str, Any],
) -> gpd.GeoDataFrame:
    """Tambahkan porsi_non_usaha, status_lahan, dan penyebab."""
    blok = blok.copy()

    def luas_irisan(area: gpd.GeoDataFrame) -> pd.Series:
        """Luas `area` di setiap Blok, per nilai kolom jenis."""
        kiri = blok[["kode", "geometry"]]
        irisan = gpd.overlay(kiri, area.explode(), how="intersection", keep_geom_type=True)
        return irisan.area.groupby([irisan["kode"], irisan["jenis"]]).sum()

    luas = blok.set_index("kode")["luas_m2"]
    porsi = luas_irisan(lahan).unstack(fill_value=0).reindex(luas.index, fill_value=0)
    porsi = porsi.div(luas, axis=0).set_axis(blok.index)
    # Dihitung dari gabungan semua jenis, bukan jumlah per jenis yang bisa tumpang tindih.
    gabungan = gpd.GeoDataFrame({"jenis": ["semua"]}, geometry=[lahan.union_all()], crs=blok.crs)
    total = luas_irisan(gabungan).droplevel("jenis").reindex(luas.index, fill_value=0) / luas
    total = total.clip(0, 1).set_axis(blok.index)
    tua = blok.geometry.intersects(bersejarah.union_all())
    padat = blok["penduduk"] / (blok["luas_m2"] / 10_000) >= aturan["padat_per_ha"]
    jauh = blok["pusat"].distance(jalan_utama.union_all()) > aturan["tanpa_akses_m"]
    terpencil = padat & jauh

    blok["porsi_non_usaha"] = total
    tertutup = total >= aturan["tidak_layak"]
    bersyarat = (total >= aturan["bersyarat"]) | tua | terpencil
    blok["status_lahan"] = np.where(
        tertutup, "tidak_layak", np.where(bersyarat, "bersyarat", "layak")
    )

    def penyebab(i: Any) -> list[str]:
        hasil = []
        if total[i] >= aturan["bersyarat"]:
            urut = porsi.loc[i].sort_values(ascending=False)
            # Tutupan terluas selalu disebut, sisanya hanya bila cukup berarti.
            hasil += [str(j) for n, (j, p) in enumerate(urut.items()) if n == 0 or p >= 0.05]
        if tua[i]:
            hasil.append("bangunan tua atau cagar budaya")
        if terpencil[i]:
            hasil.append("permukiman padat jauh dari jalan utama")
        return hasil

    blok["penyebab"] = [penyebab(i) for i in blok.index]
    return blok
