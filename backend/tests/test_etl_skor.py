"""ETL dari data OSM buatan sampai skor, di kota persegi 2 km × 1 km."""

import json
from typing import Any

import geopandas as gpd
import pandas as pd
import psycopg
import pytest
from shapely.geometry import Point, box

from etl.batas_grid import METER, WGS84, buat_blok
from etl.faktor import hitung_faktor, hitung_saingan, hitung_skor_dasar, isi_populasi_siang
from etl.lahan import beri_status, buat_lahan
from etl.objek import MANUAL, buat_objek, jenjang, petakan
from etl.simpan import simpan_blok, simpan_faktor, simpan_objek, simpan_parameter

X, Y = 700_000.0, 9_270_000.0
PAR = json.loads((MANUAL / "parameter.json").read_text(encoding="utf-8"))


def derajat(*titik: tuple[float, float]) -> list[dict[str, float]]:
    seri = gpd.GeoSeries([Point(X + x, Y + y) for x, y in titik], crs=METER).to_crs(WGS84)
    return [{"lon": p.x, "lat": p.y} for p in seri]


def node(id_: int, x: float, y: float, **tag: str) -> dict[str, Any]:
    return {"type": "node", "id": id_, "tags": tag, **derajat((x, y))[0]}


def way(id_: int, titik: list[tuple[float, float]], **tag: str) -> dict[str, Any]:
    return {"type": "way", "id": id_, "tags": tag, "geometry": derajat(*titik)}


POI = [
    node(1, 1900, 500, amenity="cafe", name="Kopi A"),
    node(2, 1910, 500, amenity="cafe", name="Kopi A"),  # tercatat ganda
    node(3, 1800, 500, amenity="cafe", name="Kopi B"),
    node(4, 1700, 400, amenity="restaurant", name="Warung"),
    node(5, 1850, 600, amenity="school", name="SMA Negeri 1 Bogor"),
    node(6, 1860, 600, amenity="school", name="SMAN 1"),  # sekolah yang sama
    node(7, 1600, 500, amenity="bank", name="Bank"),
    node(8, 1605, 500, amenity="atm"),  # di depan bank
    node(9, 1200, 500, amenity="atm"),
    node(10, 1500, 500, highway="bus_stop"),
    node(11, 1950, 900, tourism="hotel", name="Hotel"),
    node(12, 9000, 500, amenity="cafe", name="Jauh di luar kota"),
]
JALAN = [way(20, [(1000, 480), (2000, 480)], highway="primary", name="Jalan Utama")]
LAHAN = [
    # Danau menutup seluruh Blok pertama dan 40% Blok kedua.
    way(30, [(0, 750), (350, 750), (350, 1000), (0, 1000), (0, 750)], natural="water"),
    # Makam di dalam danau tidak boleh menambah luas lagi.
    way(31, [(250, 750), (350, 750), (350, 1000), (250, 1000), (250, 750)], landuse="cemetery"),
]


@pytest.fixture(scope="module")
def kelurahan() -> gpd.GeoDataFrame:
    return gpd.GeoDataFrame(
        {"kode": ["01"], "nama": ["Uji"], "kecamatan": ["Uji"], "penduduk": [8000]},
        geometry=[box(X, Y, X + 2000, Y + 1000)],
        crs=METER,
    )


@pytest.fixture(scope="module")
def objek(kelurahan: gpd.GeoDataFrame) -> gpd.GeoDataFrame:
    return buat_objek(POI, JALAN, kelurahan.union_all(), pinggir_m=2000)


@pytest.fixture(scope="module")
def lahan() -> gpd.GeoDataFrame:
    return buat_lahan(LAHAN, POI, PAR["lahan"]["buffer_m"])


@pytest.fixture(scope="module")
def blok(
    kelurahan: gpd.GeoDataFrame, objek: gpd.GeoDataFrame, lahan: gpd.GeoDataFrame
) -> gpd.GeoDataFrame:
    tua = gpd.GeoSeries([Point(X + 1100, Y + 100)], crs=METER)
    jalan = objek[objek["subtipe"] == "jalan_utama"].geometry
    hasil = beri_status(buat_blok(kelurahan), lahan, tua, jalan, PAR["lahan"])
    hasil["populasi_siang"] = isi_populasi_siang(hasil, objek)
    return hasil


@pytest.fixture(scope="module")
def faktor(blok: gpd.GeoDataFrame, objek: gpd.GeoDataFrame) -> pd.DataFrame:
    return hitung_faktor(blok, objek, PAR)


@pytest.mark.parametrize(
    ("nama", "hasil"),
    [
        ("SDN Empang 1", "sd"),
        ("SMP Negeri 5 Bogor", "smp_negeri"),
        ("SMAS Kosgoro", "sma_swasta"),
        ("SMKN 3 Bogor", "smk_negeri"),
        ("MAN 2 Kota Bogor", "ma"),
        ("MTs Yatashi", "mts"),
        ("TK Mandiri", "sekolah_lain"),
    ],
)
def test_jenjang_dari_nama(nama: str, hasil: str) -> None:
    assert jenjang(nama) == hasil


def test_objek_dengan_dua_tag_hanya_masuk_faktor_pertama() -> None:
    assert petakan({"amenity": "cafe", "tourism": "attraction"}) == (
        "kompetitor",
        "kafe",
        "coffee_shop",
    )
    assert petakan({"shop": "convenience", "name": "Warung Bu Tini"}) is None


def test_objek_ganda_dan_yang_jauh_dibuang(objek: gpd.GeoDataFrame) -> None:
    assert objek["osm_id"].is_unique
    jumlah = objek["subtipe"].value_counts()
    assert jumlah["kafe"] == 2
    assert jumlah["sma_negeri"] == 1
    assert jumlah["bank"] == 1
    assert jumlah["atm"] == 1


def test_jumlah_orang_bertanda_estimasi_dan_bersumber(objek: gpd.GeoDataFrame) -> None:
    sekolah = objek[objek["subtipe"] == "sma_negeri"].iloc[0]
    assert sekolah["orang"] == 996
    assert sekolah["estimasi"]
    assert "BPS" in sekolah["sumber"]


def test_status_lahan(blok: gpd.GeoDataFrame) -> None:
    b = blok.set_index("kode")
    assert b.loc["A1", "status_lahan"] == "tidak_layak"
    # Danau dan makam tumpang tindih, jadi porsinya tetap 40%, bukan 80%.
    assert b.loc["B1", "porsi_non_usaha"] == pytest.approx(0.4, abs=0.01)
    assert b.loc["B1", "status_lahan"] == "bersyarat"
    assert set(b.loc["B1", "penyebab"]) == {"sungai atau badan air", "makam"}
    assert b.loc["E4", "penyebab"] == ["bangunan tua atau cagar budaya"]
    assert b.loc["H2", "status_lahan"] == "layak"
    assert b.loc["H2", "penyebab"] == []


def test_faktor_hanya_untuk_blok_yang_dinilai(blok: gpd.GeoDataFrame, faktor: pd.DataFrame) -> None:
    assert "A1" not in set(faktor["kode"])
    assert faktor["nilai"].between(0, 100).all()
    assert len(faktor) == (len(blok) - 1) * 6 * 4 * 2


def test_nilai_mentah_mengikuti_radius(faktor: pd.DataFrame) -> None:
    f = faktor.set_index(["jenis_usaha", "faktor", "radius_m", "kode"])["nilai_mentah"]
    # Pusat Blok A2 berada 1.725 m dari sekolah.
    assert f["coffee_shop", "aktivitas", 1500, "A2"] == 0
    assert f["coffee_shop", "aktivitas", 2000, "A2"] == 996
    # Kompetitor selalu 500 m dan berbeda menurut Jenis Usaha.
    assert f["coffee_shop", "kompetitor", 500, "H2"] == f["coffee_shop", "kompetitor", 2000, "H2"]
    assert f["coffee_shop", "kompetitor", 500, "H2"] > f["kedai_makanan", "kompetitor", 500, "H2"]


def test_kawasan_ramai_mengalahkan_kawasan_kosong(faktor: pd.DataFrame) -> None:
    skor = hitung_skor_dasar(faktor, PAR).set_index(["jenis_usaha", "kode"])
    assert skor.loc[("coffee_shop", "H2"), "skor"] > skor.loc[("coffee_shop", "A3"), "skor"]
    assert skor["peringkat_kota"].between(0, 100).all()


def test_populasi_siang_masuk_ke_blok_tempatnya(blok: gpd.GeoDataFrame) -> None:
    ada = blok[blok["populasi_siang"] > 0]
    assert ada[["kode", "populasi_siang"]].to_numpy().tolist() == [["H2", 996.0]]


def test_saingan_paling_kuat_di_dekat_kompetitor(
    blok: gpd.GeoDataFrame, objek: gpd.GeoDataFrame
) -> None:
    s = hitung_saingan(blok, objek, PAR).set_index(["jenis_usaha", "lambda", "kode"])["jumlah"]
    assert s["coffee_shop", 2.0, "H2"] > s["coffee_shop", 2.0, "A3"] > 0


def test_hasil_tersimpan_dan_aman_diulang(
    koneksi: psycopg.Connection,
    kelurahan: gpd.GeoDataFrame,
    blok: gpd.GeoDataFrame,
    objek: gpd.GeoDataFrame,
    lahan: gpd.GeoDataFrame,
    faktor: pd.DataFrame,
) -> None:
    for _ in range(2):
        simpan_parameter(koneksi, PAR)
        simpan_blok(koneksi, kelurahan, blok)
        simpan_objek(koneksi, objek, lahan)
        simpan_faktor(
            koneksi, faktor, hitung_skor_dasar(faktor, PAR), hitung_saingan(blok, objek, PAR)
        )

    def satu(kueri: str) -> Any:
        baris = koneksi.execute(kueri.encode()).fetchone()
        assert baris is not None
        return baris[0]

    assert satu("select count(*) from tm.sel") == len(blok)
    assert satu("select sum(penduduk::float8) from tm.sel") == pytest.approx(8000, rel=1e-4)
    assert satu("select count(*) from tm.objek") == len(objek)
    assert satu("select count(*) from tm.skor_dasar") == (len(blok) - 1) * 2
    # Parameter yang tidak berubah tidak membuat versi baru.
    assert satu("select count(*) from tm.parameter") == 1
    simpan_parameter(koneksi, {**PAR, "selisih_setara": 7})
    assert satu("select count(*) from tm.parameter") == 2
    assert satu("select isi ->> 'selisih_setara' from tm.parameter where aktif") == "7"
