"""Memeriksa database hasil ETL. Jalankan dengan `uv run pytest -m data`."""

import psycopg
import pytest

from app.config import pengaturan
from etl.periksa import PEMERIKSAAN

pytestmark = pytest.mark.data


@pytest.mark.parametrize("nama", PEMERIKSAAN)
def test_pemeriksaan_data(nama: str) -> None:
    with psycopg.connect(pengaturan().database_url) as k:
        assert k.execute(PEMERIKSAAN[nama].encode()).fetchone() == (True,)


# Koordinat landmark sebagai pemeriksaan terpisah dari data ETL.
@pytest.mark.parametrize(
    ("lat", "lon", "kecamatan"),
    [
        (-6.5976, 106.7996, "Bogor Tengah"),  # Kebun Raya Bogor
        (-6.5998, 106.8118, "Bogor Tengah"),  # Universitas Pakuan
        (-6.5595, 106.7270, None),  # Dramaga, Kabupaten Bogor
    ],
)
def test_landmark_berada_di_kecamatan_yang_benar(
    lat: float, lon: float, kecamatan: str | None
) -> None:
    with psycopg.connect(pengaturan().database_url) as k:
        baris = k.execute(
            "select kecamatan from tm.sel join tm.kelurahan on kelurahan.id = kelurahan_id "
            "where st_covers(sel.geom, st_setsrid(st_makepoint(%s, %s), 4326))",
            (lon, lat),
        ).fetchall()
    assert baris == ([(kecamatan,)] if kecamatan else [])
