"""Memetakan objek OSM ke Faktor. Satu objek hanya masuk ke satu Faktor."""

import csv
import re
from collections.abc import Callable
from pathlib import Path
from typing import Any

import geopandas as gpd
import pandas as pd
from shapely.geometry import LineString, Point, Polygon
from shapely.geometry.base import BaseGeometry

from etl.batas_grid import METER, WGS84, jadi_multipolygon, poligon_relasi

MANUAL = Path(__file__).parent / "manual"
OSM = "OpenStreetMap"
MINIMARKET = re.compile(
    r"alfa ?(mart|midi|express)|indomar[e]?t|circle ?k|family ?mart|lawson", re.I
)
ROMAWI = {"I": "1", "II": "2", "III": "3", "IV": "4", "V": "5", "VI": "6"}
JALAN_UTAMA = {"trunk", "primary", "secondary"}


def baca_csv(nama: str) -> list[dict[str, str]]:
    with (MANUAL / nama).open(encoding="utf-8") as f:
        return list(csv.DictReader(f))


def geometri(elemen: dict[str, Any]) -> BaseGeometry:
    """Geometri OSM apa adanya dalam derajat: titik, garis, atau poligon."""
    if elemen["type"] == "node":
        return Point(elemen["lon"], elemen["lat"])
    if elemen["type"] == "relation":
        # Kueri "out tags geom" hanya memberi kotak batas relasi, tanpa anggotanya.
        if "members" in elemen and not (poligon := poligon_relasi(elemen)).is_empty:
            return poligon
        b = elemen["bounds"]
        return Point((b["minlon"] + b["maxlon"]) / 2, (b["minlat"] + b["maxlat"]) / 2)
    titik = [(p["lon"], p["lat"]) for p in elemen["geometry"]]
    if len(titik) > 3 and titik[0] == titik[-1]:
        return jadi_multipolygon(Polygon(titik).buffer(0))
    return LineString(titik)


def jenjang(nama: str) -> str:
    """Jenjang sekolah dari namanya, karena OSM jarang mencatat tag jenjang."""
    n = re.sub(r"[^A-Z0-9 ]", " ", nama.upper())
    negeri = bool(re.search(r"\b(NEGERI|(SMP|SMA|SMK)N)\b", n))
    for pola, hasil in (
        (r"\b(SMK|SMKN|SMKS|STM|SMEA)\b", "smk"),
        (r"\b(SMA|SMAN|SMAS|SMAIT|SMU|SMUN)\b", "sma"),
        (r"\b(SMP|SMPN|SMPS|SMPIT|SLTP)\b", "smp"),
    ):
        if re.search(pola, n):
            return f"{hasil}_{'negeri' if negeri else 'swasta'}"
    for pola, hasil in (
        (r"\b(MTS|MTSN|TSANAWIYAH)\b", "mts"),
        (r"\b(MI|MIN|MIS|IBTIDAIYAH)\b", "mi"),
        (r"\b(MA|MAN|MAS|ALIYAH)\b", "ma"),
        (r"\b(SD|SDN|SDS|SDIT|SDI|SEKOLAH DASAR)\b", "sd"),
    ):
        if re.search(pola, n):
            return hasil
    return "sekolah_lain"


def petakan(tag: dict[str, str]) -> tuple[str, str, str | None] | None:
    """(faktor, subtipe, jenis usaha) menurut urutan prioritas Tech Spec bagian 5."""
    amenity, shop = tag.get("amenity"), tag.get("shop")
    if amenity == "cafe" or shop == "coffee":
        return "kompetitor", "kafe", "coffee_shop"
    if amenity in {"restaurant", "fast_food", "food_court"}:
        return "kompetitor", amenity, "kedai_makanan"
    if amenity in {"university", "college"}:
        return "aktivitas", "kampus", None
    if amenity == "school":
        return "aktivitas", jenjang(tag.get("name", "")), None
    if "office" in tag:
        pemerintah = tag["office"] == "government"
        return "aktivitas", "kantor_pemerintah" if pemerintah else "kantor_lain", None
    if amenity in {"bank", "atm"}:
        return "daya_beli", amenity, None
    if shop == "convenience" and MINIMARKET.search(f"{tag.get('brand')} {tag.get('name')}"):
        return "daya_beli", "minimarket", None
    if tag.get("railway") == "station":
        return "akses", "stasiun", None
    if tag.get("highway") == "bus_stop":
        return "akses", "halte", None
    if tag.get("tourism") in {"attraction", "museum", "hotel"}:
        return "magnet", tag["tourism"], None
    if shop == "mall":
        return "magnet", "mal", None
    if amenity == "marketplace":
        return "magnet", "pasar", None
    return None


def _kunci_nama(nama: str) -> str:
    n = re.sub(r"\b(KOTA|BOGOR|GERBANG|PINTU|MASUK|KELUAR)\b", " ", nama.upper())
    n = re.sub(r"\b(SD|SMP|SMA|SMK) (NEGERI|N)\b", r"\1N", n)
    n = re.sub(r"\b(SD|SMP|SMA|SMK)(S| SWASTA)\b", r"\1", n)
    # Data OSM mencampur "SDN Empang 1", "SDN 1 Empang", dan "SD Negeri Empang I".
    n = " ".join(sorted(ROMAWI.get(kata, kata) for kata in re.findall(r"[A-Z0-9]+", n)))
    return re.sub(r"[^A-Z0-9]", "", n)


def _buang_ganda(
    objek: gpd.GeoDataFrame, jarak_m: float, kelompok: Callable[[Any], str]
) -> gpd.GeoDataFrame:
    """Sisakan satu objek untuk nama yang sama dalam `jarak_m`. Baris pertama yang dipertahankan."""
    buang: list[Any] = []
    kunci = objek.apply(kelompok, axis=1)
    for nama, grup in objek.groupby(kunci):
        if not nama or len(grup) < 2:
            continue
        simpan: list[BaseGeometry] = []
        for i, g in grup.geometry.items():
            if any(g.distance(s) < jarak_m for s in simpan):
                buang.append(i)
            else:
                simpan.append(g)
    return objek.drop(index=buang)


def _gabung_kampus(objek: gpd.GeoDataFrame) -> gpd.GeoDataFrame:
    """Terapkan kampus.csv: satu kampus menjadi satu objek, dan yang bukan kampus dibuang."""
    daftar = {b["osm_id"]: b for b in baca_csv("kampus.csv")}
    nama = objek["osm_id"].map(lambda i: daftar.get(i, {}).get("kampus"))
    objek = objek[nama != "abaikan"].copy()
    nama = nama[objek.index]
    objek["nama"] = nama.fillna(objek["nama"])
    objek["orang"] = objek["osm_id"].map(
        lambda i: float(daftar[i]["orang"]) if daftar.get(i, {}).get("orang") else None
    )
    objek["sumber"] = objek["osm_id"].map(lambda i: daftar.get(i, {}).get("sumber") or None)
    # Objek pertama di kampus.csv mewakili kampusnya.
    urutan = {i: n for n, i in enumerate(daftar)}
    objek = objek.sort_values("osm_id", key=lambda s: s.map(urutan).fillna(len(urutan)))
    return objek[~(objek["osm_id"].isin(daftar) & objek.duplicated("nama"))]


def buat_objek(
    poi: list[dict[str, Any]], jalan: list[dict[str, Any]], kota: BaseGeometry, pinggir_m: float
) -> gpd.GeoDataFrame:
    """Semua objek Faktor di dalam kota dan `pinggir_m` di luar batasnya."""
    baris = []
    for e in poi:
        if hasil := petakan(e["tags"]):
            faktor, subtipe, jenis = hasil
            baris.append(
                {
                    "osm_id": f"{e['type']}/{e['id']}",
                    "faktor": faktor,
                    "subtipe": subtipe,
                    "jenis_usaha": jenis,
                    "nama": e["tags"].get("name", ""),
                    "geometry": geometri(e).representative_point(),
                }
            )
    baris += [
        {
            "osm_id": f"way/{e['id']}",
            "faktor": "akses",
            "subtipe": "jalan_utama",
            "jenis_usaha": None,
            "nama": e["tags"].get("name", ""),
            "geometry": LineString([(p["lon"], p["lat"]) for p in e["geometry"]]),
        }
        for e in jalan
        if e["tags"].get("highway") in JALAN_UTAMA
    ]
    objek = gpd.GeoDataFrame(baris, crs=WGS84).to_crs(METER)
    objek = objek[objek.intersects(kota.buffer(pinggir_m))]
    objek["orang"] = None
    objek["sumber"] = None

    kampus = _gabung_kampus(objek[objek["subtipe"] == "kampus"])
    aktivitas = _buang_ganda(
        objek[(objek["faktor"] == "aktivitas") & (objek["subtipe"] != "kampus")],
        300,
        lambda o: _kunci_nama(o["nama"]) and f"{o['subtipe']}:{_kunci_nama(o['nama'])}",
    )
    usaha = _buang_ganda(
        objek[objek["faktor"].isin(["kompetitor", "magnet"])],
        150,
        lambda o: _kunci_nama(o["nama"]) and f"{o['subtipe']}:{_kunci_nama(o['nama'])}",
    )
    daya_beli = objek[objek["faktor"] == "daya_beli"]
    bank = daya_beli[daya_beli["subtipe"] == "bank"].union_all()
    # ATM di dalam atau di dekat bank sudah terwakili oleh banknya.
    daya_beli = daya_beli[
        ~((daya_beli["subtipe"] == "atm") & (daya_beli.geometry.distance(bank) < 30))
    ]
    hasil = pd.concat([kampus, aktivitas, usaha, daya_beli, objek[objek["faktor"] == "akses"]])

    bawaan = {b["subtipe"]: b for b in baca_csv("orang_bawaan.csv")}
    kosong = (hasil["faktor"] == "aktivitas") & hasil["orang"].isna()
    hasil.loc[kosong, "orang"] = hasil["subtipe"].map(
        lambda s: float(bawaan[s]["orang"]) if s in bawaan else None
    )
    hasil.loc[kosong, "sumber"] = hasil["subtipe"].map(lambda s: bawaan.get(s, {}).get("sumber"))
    # Semua angka orang adalah perkiraan: rata-rata per jenis, atau rentang dari sumber publik.
    hasil["estimasi"] = hasil["faktor"] == "aktivitas"
    hasil["sumber"] = hasil["sumber"].fillna(OSM)
    return gpd.GeoDataFrame(hasil.reset_index(drop=True), geometry="geometry", crs=METER)
