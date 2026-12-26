"""Peta lewat HTTP, dengan database berisi tiga Blok buatan."""

from typing import Any

import psycopg
import pytest
from fastapi.testclient import TestClient


def fitur(klien_kota: TestClient, jalur: str) -> list[dict[str, Any]]:
    balasan = klien_kota.get(f"/api/v1{jalur}")
    assert balasan.status_code == 200
    assert "max-age" in balasan.headers["cache-control"]
    return balasan.json()["features"]


def test_blok_memuat_status_penyebab_dan_skor_kedua_jenis_usaha(klien_kota: TestClient) -> None:
    a, b, c = fitur(klien_kota, "/blok")
    assert a["geometry"]["type"] == "MultiPolygon"
    assert a["properties"] == {
        "kode": "A1",
        "kelurahan": "Babakan",
        "status": "layak",
        "penyebab": [],
        "skor_coffee_shop": 74,
        "peringkat_coffee_shop": 90,
        "skor_kedai_makanan": 58,
        "peringkat_kedai_makanan": 60,
        "jenis_terbaik": "coffee_shop",
    }
    assert b["properties"]["penyebab"] == ["sungai atau badan air"]
    # Selisih 4,9 poin dianggap setara, walaupun setelah dibulatkan menjadi 5.
    assert b["properties"]["jenis_terbaik"] == "setara"
    # Blok yang tidak layak tidak dinilai.
    assert c["properties"]["skor_coffee_shop"] is None
    assert c["properties"]["jenis_terbaik"] is None


def test_lapisan_hanya_memuat_faktornya(klien_kota: TestClient) -> None:
    (kafe,) = fitur(klien_kota, "/lapisan/kompetitor")
    assert kafe["properties"]["nama"] == "Kopi A"
    assert kafe["geometry"]["coordinates"] == pytest.approx([106.8, -6.6], abs=0.02)
    (kampus,) = fitur(klien_kota, "/lapisan/aktivitas")
    assert kampus["properties"]["orang"] == 5000
    assert kampus["properties"]["estimasi"] is True


def test_lapisan_yang_tidak_dikenal_ditolak(klien_kota: TestClient) -> None:
    assert klien_kota.get("/api/v1/lapisan/penduduk").status_code == 422


def test_sehat(klien_kota: TestClient, url_uji: str) -> None:
    assert klien_kota.get("/api/v1/sehat").json() == {"status": "sehat", "versi_parameter": 1}
    with psycopg.connect(url_uji) as k:
        k.execute("truncate tm.parameter cascade")
    assert klien_kota.get("/api/v1/sehat").status_code == 503
