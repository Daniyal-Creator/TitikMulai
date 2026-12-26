"""Peta lewat HTTP, dengan database berisi tiga Blok buatan."""

from collections.abc import Iterator
from typing import Any

import psycopg
import pytest
from fastapi.testclient import TestClient
from psycopg.types.json import Jsonb

ISI = """
truncate tm.kelurahan, tm.sel, tm.objek, tm.parameter restart identity cascade;
insert into tm.kelurahan (kode, nama, kecamatan, penduduk, geom)
  values ('01', 'Babakan', 'Bogor Tengah', 100,
          st_multi(st_makeenvelope(106.80, -6.60, 106.81, -6.59, 4326)));
insert into tm.sel (kode, geom, pusat, luas_m2, kelurahan_id, status_lahan, penyebab)
  select kode, st_multi(st_makeenvelope(x, -6.60, x + 0.002, -6.598, 4326)),
         st_transform(st_setsrid(st_makepoint(x + 0.001, -6.599), 4326), 32748),
         62500, 1, status, penyebab
  from (values ('A1', 106.800, 'layak', '{}'::text[]),
               ('B1', 106.802, 'bersyarat', '{makam}'),
               ('C1', 106.804, 'tidak_layak', '{sungai atau badan air}'))
    as b (kode, x, status, penyebab);
insert into tm.skor_dasar (sel_id, jenis_usaha, skor, peringkat_kota)
  values (1, 'coffee_shop', 74.4, 90), (1, 'kedai_makanan', 58, 60),
         (2, 'coffee_shop', 60, 50), (2, 'kedai_makanan', 64.9, 70);
insert into tm.objek (osm_id, faktor, subtipe, jenis_usaha, nama, orang, estimasi, sumber, geom)
  values ('node/1', 'kompetitor', 'kafe', 'coffee_shop', 'Kopi A', null, false, 'OSM',
          st_transform(st_setsrid(st_makepoint(106.801, -6.599), 4326), 32748)),
         ('node/2', 'aktivitas', 'kampus', null, 'Kampus A', 5000, true, 'PDDikti',
          st_transform(st_setsrid(st_makepoint(106.803, -6.599), 4326), 32748));
"""


@pytest.fixture
def klien(url_uji: str, klien_api: TestClient) -> Iterator[TestClient]:
    with psycopg.connect(url_uji) as k:
        k.execute(ISI)
        k.execute(
            "insert into tm.parameter (isi, aktif) values (%s, true)",
            (Jsonb({"selisih_setara": 5}),),
        )
    yield klien_api
    with psycopg.connect(url_uji) as k:
        k.execute("truncate tm.kelurahan, tm.sel, tm.objek, tm.parameter restart identity cascade")


def fitur(klien: TestClient, jalur: str) -> list[dict[str, Any]]:
    balasan = klien.get(f"/api/v1{jalur}")
    assert balasan.status_code == 200
    assert "max-age" in balasan.headers["cache-control"]
    return balasan.json()["features"]


def test_blok_memuat_status_penyebab_dan_skor_kedua_jenis_usaha(klien: TestClient) -> None:
    a, b, c = fitur(klien, "/blok")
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
    assert b["properties"]["penyebab"] == ["makam"]
    # Selisih 4,9 poin dianggap setara, walaupun setelah dibulatkan menjadi 5.
    assert b["properties"]["jenis_terbaik"] == "setara"
    # Blok yang tidak layak tidak dinilai.
    assert c["properties"]["skor_coffee_shop"] is None
    assert c["properties"]["jenis_terbaik"] is None


def test_lapisan_hanya_memuat_faktornya(klien: TestClient) -> None:
    (kafe,) = fitur(klien, "/lapisan/kompetitor")
    assert kafe["properties"]["nama"] == "Kopi A"
    assert kafe["geometry"]["coordinates"] == pytest.approx([106.801, -6.599])
    (kampus,) = fitur(klien, "/lapisan/aktivitas")
    assert kampus["properties"]["orang"] == 5000
    assert kampus["properties"]["estimasi"] is True


def test_lapisan_yang_tidak_dikenal_ditolak(klien: TestClient) -> None:
    assert klien.get("/api/v1/lapisan/penduduk").status_code == 422


def test_sehat(klien: TestClient, url_uji: str) -> None:
    assert klien.get("/api/v1/sehat").json() == {"status": "sehat", "versi_parameter": 1}
    with psycopg.connect(url_uji) as k:
        k.execute("truncate tm.parameter")
    assert klien.get("/api/v1/sehat").status_code == 503
