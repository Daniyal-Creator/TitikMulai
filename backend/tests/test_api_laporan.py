"""F5 bagian pertama: Laporan Lokasi."""

import re
from typing import Any

import psycopg
import pytest
from fastapi.testclient import TestClient
from kota_uji import lokasi
from test_api_asumsi import SesiOmzet

from app.laporan import pdf

HTML: list[str] = []


@pytest.fixture(autouse=True)
def rekam_html(monkeypatch: pytest.MonkeyPatch) -> None:
    """Rekam isi laporan. PDF aslinya diuji terpisah, karena butuh pustaka sistem Linux."""
    HTML.clear()

    def tiruan(html: str) -> bytes:
        HTML.append(html)
        return b"%PDF-tiruan"

    monkeypatch.setattr(pdf, "jadi_pdf", tiruan)


def teks(html: str) -> str:
    html = re.sub(r"<(style|svg).*?</\1>", " ", html, flags=re.S)
    return re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", html))


@pytest.fixture
def buka(klien_kota: TestClient, koneksi: psycopg.Connection) -> Any:
    def _buka(brief: str = "coffee shop, modal 150 juta", dx: float = 300) -> SesiOmzet:
        return SesiOmzet(klien_kota, lokasi(koneksi, dx), brief)

    return _buka


def setujui(sesi: SesiOmzet) -> dict[str, Any]:
    hasil = sesi.sampai_asumsi()
    assert sesi.lihat()["laporan"] is None
    assert sesi.kirim("asumsi", hasil["asumsi"]).json() == {"status": "membuat_laporan"}
    sesi.log = [i for t, i in sesi.ikuti() if t == "tool_selesai"]
    return sesi.lihat()


def test_laporan_dibuat_setelah_asumsi_disetujui(buka: Any) -> None:
    sesi = buka()
    isi = setujui(sesi)
    assert isi["status"] == "menunggu_aksi"
    assert [i["tool"] for i in sesi.log] == ["estimasi_omzet", "buat_laporan_pdf"]
    # Tautan laporan tidak ditulis di log.
    assert isi["laporan"].split("/")[-1].removesuffix(".pdf") not in str(sesi.log)

    # Siapa pun yang punya tautannya bisa membuka, tanpa token sesi.
    balasan = sesi.klien.get(isi["laporan"])
    assert balasan.status_code == 200
    assert balasan.headers["content-type"] == "application/pdf"
    assert balasan.headers["content-disposition"].startswith("inline")
    assert "noindex" in balasan.headers["x-robots-tag"]
    unduh = sesi.klien.get(isi["laporan"], params={"unduh": "1"})
    assert unduh.headers["content-disposition"].startswith("attachment")


def test_isi_laporan_lengkap(buka: Any) -> None:
    sesi = buka()
    hasil = setujui(sesi)["hasil"]
    isi = teks(HTML[-1])
    assert f"{hasil['skor']}/100" in isi
    assert hasil["label"] in isi
    assert f"{hasil['skor']}%" not in isi
    for faktor in hasil["faktor"]:
        assert faktor["label"] in isi
        assert faktor["sumber"] in isi
    (alternatif,) = hasil["alternatif"]
    assert alternatif["nama"] in isi
    assert alternatif["alasan"] in isi
    for nilai in (hasil["omzet"][k] for k in ("pesimis", "moderat", "optimis")):
        assert f"Rp{nilai:,}".replace(",", ".") in isi
    assert "Rp40.000" in isi  # asumsi belanja
    assert "Skala toko" in isi
    assert "Checklist survei" in isi
    for catatan in hasil["catatan"]:
        assert catatan in isi
    for sumber in ("OpenStreetMap", "ODbL", "Dukcapil", "BPS"):
        assert sumber in isi
    assert "bukan peluang usaha berhasil" in isi
    # Peta memuat Blok, Titik, dan nomor alternatif.
    svg = re.search(r"<svg.*?</svg>", HTML[-1], re.S)
    assert svg is not None
    assert svg.group().count('class="blok') == 3
    assert ">1</text>" in svg.group()


def test_titik_terbaik_tanpa_alternatif_tetap_bisa_dibuat(buka: Any) -> None:
    setujui(buka(dx=125))
    assert "sudah yang terbaik" in teks(HTML[-1])


def test_teks_pengguna_tidak_menjadi_html(buka: Any) -> None:
    setujui(buka("coffee shop <script>alert(1)</script> <img src=x>"))
    assert "<script>" not in HTML[-1]
    assert "<img" not in HTML[-1]


def test_laporan_ditolak_sebelum_asumsi_disetujui(buka: Any, koneksi: psycopg.Connection) -> None:
    sesi = buka()
    sesi.sampai_asumsi()
    assert sesi.lihat()["laporan"] is None
    assert HTML == []
    assert koneksi.execute("select count(*) from tm.laporan").fetchone() == (0,)


def test_tautan_yang_salah(klien_kota: TestClient) -> None:
    balasan = klien_kota.get("/api/v1/laporan/tidak-ada.pdf")
    assert balasan.status_code == 404
    assert balasan.json()["kode"] == "LAPORAN_TIDAK_ADA"


def test_pdf_yang_gagal_bisa_dibuat_ulang_tanpa_analisis_ulang(
    buka: Any, monkeypatch: pytest.MonkeyPatch
) -> None:
    sesi = buka()
    hasil = sesi.sampai_asumsi()

    def rusak(_: str) -> bytes:
        raise OSError("font tidak ditemukan")

    berhasil = pdf.jadi_pdf
    monkeypatch.setattr(pdf, "jadi_pdf", rusak)
    sesi.kirim("asumsi", hasil["asumsi"])
    sesi.ikuti()
    isi = sesi.lihat()
    assert isi["status"] == "gagal"
    # Hasil dan omzet yang sudah dikunci tidak hilang.
    assert isi["hasil"]["omzet"] == hasil["omzet"]

    monkeypatch.setattr(pdf, "jadi_pdf", berhasil)
    balasan = sesi.klien.post(f"/api/v1/sesi/{sesi.id}/lanjut", headers=sesi.kepala)
    assert balasan.json() == {"status": "membuat_laporan"}
    selesai = [i["tool"] for t, i in sesi.ikuti() if t == "tool_selesai"]
    assert selesai == ["buat_laporan_pdf"]
    assert sesi.lihat()["laporan"]
