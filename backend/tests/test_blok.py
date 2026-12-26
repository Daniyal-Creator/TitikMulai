"""Kota buatan: dua kelurahan bersebelahan, 1000 m × 500 m, tidak sejajar dengan grid."""

import geopandas as gpd
import psycopg
import pytest
from shapely.geometry import Point, box

from app.db.migrasi import jalankan_migrasi
from etl.batas_grid import METER, buat_blok, huruf_kolom, poligon_relasi
from etl.simpan import simpan_blok

X, Y = 700_100.0, 9_270_100.0


@pytest.fixture(scope="module")
def kelurahan() -> gpd.GeoDataFrame:
    return gpd.GeoDataFrame(
        {
            "kode": ["01", "02"],
            "nama": ["Barat", "Timur"],
            "kecamatan": ["Uji", "Uji"],
            "penduduk": [1000, 9000],
        },
        geometry=[box(X, Y, X + 500, Y + 500), box(X + 500, Y, X + 1000, Y + 500)],
        crs=METER,
    )


@pytest.fixture(scope="module")
def blok(kelurahan: gpd.GeoDataFrame) -> gpd.GeoDataFrame:
    return buat_blok(kelurahan)


@pytest.mark.parametrize(("n", "huruf"), [(0, "A"), (25, "Z"), (26, "AA"), (51, "AZ"), (52, "BA")])
def test_huruf_kolom(n: int, huruf: str) -> None:
    assert huruf_kolom(n) == huruf


def test_setiap_titik_di_kota_punya_tepat_satu_blok(blok: gpd.GeoDataFrame) -> None:
    for dx, dy in [(1, 1), (499, 250), (501, 250), (999, 499), (333, 77)]:
        assert blok.contains(Point(X + dx, Y + dy)).sum() == 1
    assert blok.area.sum() == pytest.approx(500_000)


def test_kode_blok_dihitung_dari_barat_laut(blok: gpd.GeoDataFrame) -> None:
    assert blok["kode"].is_unique
    assert blok[blok.contains(Point(X + 1, Y + 499))]["kode"].item() == "A1"
    assert blok[blok.contains(Point(X + 999, Y + 1))]["kode"].item() == "E3"


def test_penduduk_terbagi_tanpa_berkurang(blok: gpd.GeoDataFrame) -> None:
    assert blok["penduduk"].sum() == pytest.approx(10_000)
    # Kelurahan timur sembilan kali lebih padat.
    per = blok.groupby("kode_kelurahan")[["penduduk", "luas_m2"]].sum()
    assert per.loc["02", "penduduk"] > per.loc["01", "penduduk"] * 5


def test_poligon_relasi_dengan_lubang() -> None:
    def way(peran: str, titik: list[tuple[float, float]]) -> dict:
        return {
            "type": "way",
            "role": peran,
            "geometry": [{"lon": x, "lat": y} for x, y in titik],
        }

    relasi = {
        "members": [
            # Batas luar terpecah menjadi dua way, seperti di OSM.
            way("outer", [(0, 0), (4, 0), (4, 4)]),
            way("outer", [(4, 4), (0, 4), (0, 0)]),
            way("inner", [(1, 1), (2, 1), (2, 2), (1, 2), (1, 1)]),
        ]
    }
    assert poligon_relasi(relasi).area == pytest.approx(15)


def test_simpan_blok_aman_diulang(
    koneksi: psycopg.Connection, kelurahan: gpd.GeoDataFrame, blok: gpd.GeoDataFrame
) -> None:
    for _ in range(2):
        simpan_blok(koneksi, kelurahan, blok)
    baris = koneksi.execute(
        "select count(*), sum(penduduk::float8), count(distinct kelurahan_id) from tm.sel"
    ).fetchone()
    assert baris is not None
    assert baris[0] == len(blok)
    assert baris[1] == pytest.approx(10_000, rel=1e-4)
    assert baris[2] == 2


def test_migrasi_hanya_berjalan_sekali(koneksi: psycopg.Connection) -> None:
    assert jalankan_migrasi(koneksi) == []
