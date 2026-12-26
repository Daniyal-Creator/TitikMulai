"""Mengunduh data OSM sekali lewat Overpass dan menyimpannya di etl/mentah/."""

import json
import time
from pathlib import Path
from typing import Any

import httpx

MENTAH = Path(__file__).parent / "mentah"
OVERPASS = "https://overpass-api.de/api/interpreter"
ID_KOTA = 14745927
# Kota Bogor ditambah pinggiran sekitar 2 km, supaya Blok di tepi kota
# tetap menghitung objek di seberang batasnya.
KOTAK = "(-6.70,106.71,-6.49,106.87)"

KUERI = {
    "poi": (
        '(nwr[amenity~"^(cafe|restaurant|fast_food|food_court|university|college|school'
        f'|bank|atm|marketplace)$"]{KOTAK};'
        f'nwr[shop~"^(coffee|convenience|mall)$"]{KOTAK};nwr[office]{KOTAK};'
        f'nwr[tourism~"^(attraction|museum|hotel)$"]{KOTAK};nwr[railway=station]{KOTAK};'
        f"nwr[highway=bus_stop]{KOTAK};);out tags geom;"
    ),
    "jalan_utama": f'way[highway~"^(trunk|primary|secondary)$"]{KOTAK};out tags geom;',
    "jalan": (
        'way[highway~"^(trunk|primary|secondary|tertiary|residential|unclassified)$"][name]'
        f"{KOTAK};out tags geom;"
    ),
    "tempat": (
        f'(nwr[place~"^(suburb|neighbourhood|quarter|village|hamlet)$"][name]{KOTAK};'
        'nwr[amenity~"^(hospital|place_of_worship|police|townhall|community_centre)$"][name]'
        f"{KOTAK};);out tags center;"
    ),
    "lahan": (
        f"(way[natural=water]{KOTAK};rel[natural=water]{KOTAK};"
        f'way[waterway~"^(riverbank|river|stream)$"]{KOTAK};rel[waterway=riverbank]{KOTAK};'
        f'wr[landuse~"^(cemetery|forest|military)$"]{KOTAK};wr[amenity=grave_yard]{KOTAK};'
        f'way[railway=rail]{KOTAK};wr[leisure~"^(park|garden|nature_reserve)$"]{KOTAK};'
        f"nwr[historic]{KOTAK};);out geom;"
    ),
    "batas": (
        f'(rel({ID_KOTA});rel["boundary"="administrative"]["admin_level"~"^(6|7)$"]'
        f'["ref:kemendagri"~"^32\\.71"]{KOTAK};);out geom;'
    ),
}


def ambil(nama: str) -> list[dict[str, Any]]:
    """Elemen OSM untuk satu kelompok. Berkas yang sudah ada tidak diunduh ulang."""
    berkas = MENTAH / f"{nama}.json"
    if not berkas.exists():
        MENTAH.mkdir(exist_ok=True)
        berkas.write_text(_unduh(nama, KUERI[nama]), encoding="utf-8")
    return json.loads(berkas.read_text(encoding="utf-8"))["elements"]


def _unduh(nama: str, kueri: str) -> str:
    # Server publik sering penuh, jadi permintaan diulang dengan jeda yang berlipat.
    for jeda in (0, 45, 90, 180):
        time.sleep(jeda)
        try:
            balasan = httpx.post(
                OVERPASS,
                data={"data": f"[out:json][timeout:100];{kueri}"},
                headers={"User-Agent": "etl-client/1.0"},
                timeout=120,
            )
            if balasan.is_success and balasan.json().get("elements"):
                return balasan.text
        except (httpx.HTTPError, ValueError) as galat:
            print(f"  {nama}: {type(galat).__name__}")
        print(f"  {nama}: Overpass belum menjawab, mencoba lagi")
    raise RuntimeError(f"Data OSM '{nama}' gagal diunduh. Coba lagi beberapa menit lagi.")
