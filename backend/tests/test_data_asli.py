"""Memeriksa database hasil ETL. Jalankan dengan `uv run pytest -m data`."""

import asyncio

import psycopg
import pytest
from psycopg.types.json import Jsonb

from app.config import pengaturan
from app.tools.cek_wilayah_layanan import cek_titik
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


@pytest.mark.parametrize(
    ("lat", "lon", "status"),
    [
        (-6.5976, 106.7996, "tidak_layak"),  # Kebun Raya Bogor
        (-6.6018, 106.8052, None),  # sekitar Tugu Kujang, harus bisa dinilai
    ],
)
def test_status_lahan_landmark(lat: float, lon: float, status: str | None) -> None:
    with psycopg.connect(pengaturan().database_url) as k:
        baris = k.execute(
            "select status_lahan from tm.sel "
            "where st_covers(geom, st_setsrid(st_makepoint(%s, %s), 4326))",
            (lon, lat),
        ).fetchone()
    assert baris is not None
    assert baris[0] == status if status else baris[0] != "tidak_layak"


@pytest.mark.parametrize(
    ("lat", "lon", "kode"),
    [
        (-6.5595, 106.7270, "DI_LUAR_WILAYAH"),  # Dramaga
        (-6.5976, 106.7996, "LAHAN_TIDAK_LAYAK"),  # Kebun Raya
        (-6.6028, 106.8080, None),  # Jalan Pajajaran
    ],
)
def test_cek_titik_dengan_data_asli(lat: float, lon: float, kode: str | None) -> None:
    async def jalankan() -> None:
        async with await psycopg.AsyncConnection.connect(pengaturan().database_url) as k:
            hasil = await cek_titik(k, lat, lon)
            assert hasil.kode == kode
            if kode:
                ganti = hasil.titik_terdekat
                assert ganti is not None
                assert (await cek_titik(k, ganti.lat, ganti.lon)).boleh

    asyncio.run(jalankan())


def test_titik_di_badan_sungai_ditolak() -> None:
    """Titik di tengah 20 bagian sungai terluas yang Blok-nya sendiri masih dinilai."""

    async def jalankan() -> None:
        async with await psycopg.AsyncConnection.connect(pengaturan().database_url) as k:
            hasil = await k.execute(
                "select st_y(t), st_x(t) from (select st_transform(st_pointonsurface("
                "st_intersection(l.geom, st_transform(s.geom, 32748))), 4326) t, "
                "st_area(st_intersection(l.geom, st_transform(s.geom, 32748))) luas "
                "from tm.lahan_non_usaha l join tm.sel s "
                "on st_intersects(l.geom, st_transform(s.geom, 32748)) "
                "where l.jenis like 'sungai%' and s.status_lahan <> 'tidak_layak' "
                "order by luas desc limit 20) x"
            )
            titik = await hasil.fetchall()
            assert len(titik) == 20
            for lat, lon in titik:
                cek = await cek_titik(k, lat, lon)
                assert cek.kode == "LAHAN_TIDAK_LAYAK"
                assert cek.titik_terdekat is not None
                ganti = cek.titik_terdekat
                assert (await cek_titik(k, ganti.lat, ganti.lon)).boleh

    asyncio.run(jalankan())


def test_skor_tool_sama_dengan_peta_blok_bila_bobotnya_standar() -> None:
    """Rumus di SQL dan rumus inti harus menghasilkan angka yang sama."""
    from app.tools.hitung_skor import KUERI_SKOR

    with psycopg.connect(pengaturan().database_url) as k:
        baris = k.execute("select isi from tm.parameter where aktif").fetchone()
        assert baris is not None
        for jenis, bobot in baris[0]["bobot"].items():
            for sel, skor, peringkat in k.execute(
                "select sel_id, skor, peringkat_kota from tm.skor_dasar "
                "where jenis_usaha = %s order by sel_id limit 15",
                (jenis,),
            ).fetchall():
                hasil = k.execute(
                    KUERI_SKOR,
                    {"jenis": jenis, "radius": 1000, "bobot": Jsonb(bobot), "sel": sel},
                ).fetchone()
                assert hasil is not None
                assert hasil[0] == pytest.approx(skor, abs=0.01)
                assert hasil[1] == peringkat


@pytest.mark.parametrize("jenis", ["coffee_shop", "kedai_makanan"])
def test_alternatif_dengan_data_asli(jenis: str) -> None:
    """Dari 12 Blok acak di seluruh rentang skor."""
    from app.tools.cari_titik_alternatif import cari_titik_alternatif
    from app.tools.dasar import Konteks

    async def jalankan() -> int:
        jumlah = 0
        async with await psycopg.AsyncConnection.connect(pengaturan().database_url) as k:
            bobot = (
                await (await k.execute("select isi from tm.parameter where aktif")).fetchall()
            )[0][0]["bobot"][jenis]
            hasil = await k.execute(
                "select s.kode, d.skor from tm.skor_dasar d join tm.sel s on s.id = d.sel_id "
                "where d.jenis_usaha = %s order by md5(s.kode) limit 12",
                (jenis,),
            )
            for blok, skor in await hasil.fetchall():
                h = await cari_titik_alternatif(Konteks(k, blok, jenis, bobot, 1000), 2000)
                assert len(h.alternatif) <= 3
                assert h.sudah_terbaik == (not h.alternatif)
                for a in h.alternatif:
                    jumlah += 1
                    assert a.skor > round(skor - 0.001)
                    assert a.jarak_m <= 2000
                    cek = await cek_titik(k, a.lat, a.lon)
                    assert cek.boleh
                    assert cek.blok == a.blok
        return jumlah

    assert asyncio.run(jalankan()) > 10
