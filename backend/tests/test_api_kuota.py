"""Batas harian dan akun demo."""

import time
from collections.abc import Iterator
from typing import Any

import psycopg
import pytest
from fastapi.testclient import TestClient
from kota_uji import lokasi

from app import keamanan
from app.config import pengaturan

SURAT, SANDI = "demo@contoh.id", "sandi-uji-demo"


@pytest.fixture(autouse=True)
def batas(monkeypatch: pytest.MonkeyPatch) -> Iterator[None]:
    for nama, nilai in {
        "KUOTA_PENGUNJUNG": "2",
        "KUOTA_IP": "3",
        "KUOTA_DEMO": "4",
        "DEMO_USER": SURAT,
        "DEMO_PASSWORD": SANDI,
    }.items():
        monkeypatch.setenv(nama, nilai)
    pengaturan.cache_clear()
    yield
    pengaturan.cache_clear()


class Pengunjung:
    def __init__(self, klien: TestClient, titik: dict[str, float]) -> None:
        self.klien, self.titik = klien, titik

    def analisis(self, id: str | None = "a" * 32, brief: str = "buka kopi", **kepala: str) -> Any:
        if id:
            kepala["X-Pengunjung"] = id
        return self.klien.post("/api/v1/sesi", json={"brief": brief, **self.titik}, headers=kepala)


@pytest.fixture
def tamu(klien_kota: TestClient, koneksi: psycopg.Connection) -> Pengunjung:
    return Pengunjung(klien_kota, lokasi(koneksi, 125))


def test_kuota_pengunjung_habis_dengan_pesan_yang_jelas(tamu: Pengunjung) -> None:
    assert [tamu.analisis().status_code for _ in range(3)] == [201, 201, 429]
    isi = tamu.analisis().json()
    assert isi["kode"] == "KUOTA_HABIS"
    assert "2 analisis" in isi["pesan"]
    assert "besok" in isi["pesan"]
    # Tengah malam waktu Jakarta berikutnya.
    assert isi["coba_lagi"].endswith("T00:00:00+07:00")


def test_batas_ip_menahan_yang_terus_mengganti_identitas(tamu: Pengunjung) -> None:
    kode = [tamu.analisis(id=huruf * 32).status_code for huruf in "abcd"]
    assert kode == [201, 201, 201, 429]
    # Tanpa identitas pun tetap terkena batas IP.
    assert tamu.analisis(id=None).status_code == 429


def test_penolakan_tidak_mengurangi_kuota(tamu: Pengunjung) -> None:
    for _ in range(5):
        assert tamu.analisis(brief="buka laundry").status_code == 422
    assert tamu.analisis().status_code == 201
    assert tamu.analisis().status_code == 201


def test_kuota_kembali_di_hari_berikutnya(tamu: Pengunjung, url_uji: str) -> None:
    for _ in range(3):
        tamu.analisis()
    with psycopg.connect(url_uji) as k:
        k.execute("update tm.kuota set tanggal = tanggal - 1")
    assert tamu.analisis().status_code == 201


def test_identitas_asli_tidak_disimpan(tamu: Pengunjung, koneksi: psycopg.Connection) -> None:
    tamu.analisis(id="b" * 32)
    kunci = " ".join(b[0] for b in koneksi.execute("select kunci from tm.kuota").fetchall())
    assert "b" * 32 not in kunci
    assert "testclient" not in kunci


def masuk(klien: TestClient, surat: str = SURAT, sandi: str = SANDI) -> Any:
    return klien.post("/api/v1/masuk", json={"email": surat, "kata_sandi": sandi})


def test_akun_demo_punya_kuota_sendiri(tamu: Pengunjung) -> None:
    for _ in range(3):
        tamu.analisis()
    balasan = masuk(tamu.klien, surat=" Demo@Contoh.id ")
    assert balasan.status_code == 200
    kepala = {"Authorization": f"Bearer {balasan.json()['token']}"}
    kode = [tamu.analisis(**kepala).status_code for _ in range(5)]
    assert kode == [201, 201, 201, 201, 429]


@pytest.mark.parametrize(
    ("surat", "sandi"), [(SURAT, "salah-sandi"), ("lain@contoh.id", SANDI), ("", "")]
)
def test_masuk_yang_salah_ditolak(klien_kota: TestClient, surat: str, sandi: str) -> None:
    balasan = masuk(klien_kota, surat, sandi)
    assert balasan.status_code == 401
    assert balasan.json()["kode"] == "MASUK_SALAH"


def test_tanpa_akun_demo_tidak_ada_yang_bisa_masuk(
    klien_kota: TestClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setenv("DEMO_USER", "")
    monkeypatch.setenv("DEMO_PASSWORD", "")
    pengaturan.cache_clear()
    assert masuk(klien_kota, "", "").status_code == 401


def test_token_akun_palsu_atau_kedaluwarsa_dianggap_tamu(monkeypatch: pytest.MonkeyPatch) -> None:
    token = keamanan.buat_token_akun("demo")
    assert keamanan.baca_token_akun(token) == "demo"
    isi, tanda = token.split(".")
    for palsu in ("", "x", f"{isi}x.{tanda}", f"{isi}.{tanda[:-2]}aa", f"é.{tanda}"):
        assert keamanan.baca_token_akun(palsu) is None
    nanti = time.time() + keamanan.MASA_AKUN_DETIK + 1
    monkeypatch.setattr(keamanan.time, "time", lambda: nanti)
    assert keamanan.baca_token_akun(token) is None


@pytest.mark.parametrize("kunci", [None, "", "pendek"])
def test_kunci_lemah_ditolak_di_server_live(
    monkeypatch: pytest.MonkeyPatch, kunci: str | None
) -> None:
    monkeypatch.setenv("VERCEL", "1")
    if kunci is None:
        monkeypatch.delenv("SECRET_KEY", raising=False)
    else:
        monkeypatch.setenv("SECRET_KEY", kunci)
    pengaturan.cache_clear()
    with pytest.raises(ValueError, match="SECRET_KEY"):
        pengaturan()
