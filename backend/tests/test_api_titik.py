"""F1 lewat HTTP: pencarian tempat, pemeriksaan Titik, dan Brief Usaha."""

from typing import Any

import psycopg
import pytest
from fastapi.testclient import TestClient
from kota_uji import lokasi

BRIEF = "Buka coffee shop, modal 150 juta, target mahasiswa"
DRAMAGA = {"lat": -6.5595, "lon": 106.7270}


def cek(klien: TestClient, titik: dict[str, float]) -> dict:
    balasan = klien.post("/api/v1/titik/cek", json=titik)
    assert balasan.status_code == 200
    return balasan.json()


def test_titik_layak_diterima_beserta_bloknya(
    klien_kota: TestClient, koneksi: psycopg.Connection
) -> None:
    hasil = cek(klien_kota, lokasi(koneksi, 125))
    assert hasil["boleh"] is True
    assert hasil["blok"] == "A1"
    assert hasil["nama"] == "Blok A1, Babakan"
    assert hasil["titik_terdekat"] is None


@pytest.mark.parametrize(
    ("dx", "kode", "penyebab"),
    [
        (375, "LAHAN_TIDAK_LAYAK", "sungai atau badan air"),  # sungai di Blok yang dinilai
        (650, "LAHAN_TIDAK_LAYAK", "makam"),
        (525, "LAHAN_TIDAK_LAYAK", "makam"),  # di luar makam, tetapi Bloknya tidak layak
        (900, "DI_LUAR_WILAYAH", None),
    ],
)
def test_titik_ditolak_dengan_pengganti_yang_bisa_dipakai(
    klien_kota: TestClient,
    koneksi: psycopg.Connection,
    dx: float,
    kode: str,
    penyebab: str | None,
) -> None:
    hasil = cek(klien_kota, lokasi(koneksi, dx))
    assert hasil["boleh"] is False
    assert hasil["kode"] == kode
    assert hasil["penyebab"] == penyebab
    assert hasil["pesan"]
    ganti = hasil["titik_terdekat"]
    assert cek(klien_kota, {"lat": ganti["lat"], "lon": ganti["lon"]})["boleh"] is True


def test_pengganti_adalah_yang_terdekat(
    klien_kota: TestClient, koneksi: psycopg.Connection
) -> None:
    # 5 m dari tepi timur sungai, jadi penggantinya di seberang tepi itu.
    ganti = cek(klien_kota, lokasi(koneksi, 390))["titik_terdekat"]
    assert ganti["jarak_m"] < 15
    assert ganti["blok"] == "B1"


def test_cari_tempat(klien_kota: TestClient) -> None:
    def cari(q: str) -> list[str]:
        balasan = klien_kota.get("/api/v1/tempat", params={"q": q})
        assert balasan.status_code == 200
        return [t["nama"] for t in balasan.json()]

    assert cari("pakuan")[0] == "Universitas Pakuan"
    assert cari("jl. pajajaran")[0] == "Jalan Pajajaran"
    assert cari("Stasion Bogor")[0] == "Stasiun Bogor"  # salah ketik
    assert cari("p") == []
    assert cari("%%%") == []


def test_brief_dan_titik_yang_sah_membuat_sesi(
    klien_kota: TestClient, koneksi: psycopg.Connection
) -> None:
    balasan = klien_kota.post("/api/v1/sesi", json={"brief": BRIEF, **lokasi(koneksi, 125)})
    assert balasan.status_code == 201
    isi = balasan.json()
    assert isi["brief"]["jenis_usaha"] == "coffee_shop"
    assert isi["brief"]["modal_rupiah"] == 150_000_000
    assert isi["titik"]["blok"] == "A1"
    baris = koneksi.execute("select id::text, token_hash, versi_parameter from tm.sesi").fetchone()
    assert baris is not None
    assert baris[0] == isi["id"]
    # Token asli tidak pernah disimpan.
    assert len(isi["token"]) >= 40
    assert isi["token"] not in baris[1]
    assert baris[2] == 1


@pytest.mark.parametrize(
    ("brief", "kode", "potongan"),
    [
        ("modal 150 juta, target mahasiswa", "BRIEF_KURANG", "coffee shop atau kedai makanan"),
        ("buka laundry", "JENIS_TIDAK_DIDUKUNG", "Laundry belum didukung"),
    ],
)
def test_brief_yang_belum_bisa_dinilai(
    klien_kota: TestClient, koneksi: psycopg.Connection, brief: str, kode: str, potongan: str
) -> None:
    balasan = klien_kota.post("/api/v1/sesi", json={"brief": brief, **lokasi(koneksi, 125)})
    assert balasan.status_code == 422
    assert balasan.json()["kode"] == kode
    assert potongan in balasan.json()["pesan"]
    assert koneksi.execute("select count(*) from tm.sesi").fetchone() == (0,)


def test_sesi_menolak_titik_di_luar_kota(klien_kota: TestClient) -> None:
    balasan = klien_kota.post("/api/v1/sesi", json={"brief": BRIEF, **DRAMAGA})
    assert balasan.status_code == 422
    assert balasan.json()["kode"] == "DI_LUAR_WILAYAH"
    assert balasan.json()["titik_terdekat"]["blok"]


@pytest.mark.parametrize("brief", ["", "   ", "a" * 501])
def test_panjang_brief_dibatasi(klien_kota: TestClient, brief: str) -> None:
    balasan = klien_kota.post("/api/v1/sesi", json={"brief": brief, "lat": -6.6, "lon": 106.8})
    assert balasan.status_code == 422


def test_data_tersimpan_sebelum_jawaban_dikirim(
    klien_kota: TestClient, koneksi: psycopg.Connection, url_uji: str
) -> None:
    """Browser bisa langsung meminta sesi begitu menerima jawabannya."""
    asli, tersimpan = klien_kota.app, []

    async def intip(scope: Any, receive: Any, send: Any) -> None:
        async def kirim(pesan: Any) -> None:
            if pesan["type"] == "http.response.start":
                with psycopg.connect(url_uji) as k:
                    tersimpan.append(k.execute("select count(*) from tm.sesi").fetchone())
            await send(pesan)

        await asli(scope, receive, kirim)

    klien = TestClient(intip)
    klien.portal = klien_kota.portal  # Event loop yang sama dengan pool koneksinya.
    balasan = klien.post("/api/v1/sesi", json={"brief": BRIEF, **lokasi(koneksi, 125)})
    assert balasan.status_code == 201
    assert tersimpan == [(1,)]
