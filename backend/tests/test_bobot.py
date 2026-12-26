"""Pembatasan bobot usulan agen."""

import random

import pytest

from app.agen.brief import BriefTerurai
from app.agen.pembaca import Usulan, UsulanBobot
from app.agen.rencana import rencana_dari_usulan
from app.inti.bobot import sesuaikan_bobot

DASAR = {
    "aktivitas": 30,
    "kompetitor": 20,
    "penduduk": 15,
    "daya_beli": 15,
    "akses": 12,
    "magnet": 8,
}


def test_usulan_wajar_dipakai_utuh() -> None:
    hasil = sesuaikan_bobot(DASAR, {"aktivitas": 38})
    assert hasil["aktivitas"] == 38
    assert sum(hasil.values()) == pytest.approx(100, abs=0.05)
    assert all(hasil[k] < DASAR[k] for k in DASAR if k != "aktivitas")


def test_usulan_apa_pun_tetap_dalam_batas() -> None:
    acak = random.Random(1)  # noqa: S311 - hanya untuk tes
    for _ in range(10_000):
        usulan = {k: acak.uniform(-500, 500) for k in acak.sample(list(DASAR), acak.randint(0, 6))}
        hasil = sesuaikan_bobot(DASAR, usulan)
        assert sum(hasil.values()) == pytest.approx(100, abs=0.05)
        assert all(max(0, DASAR[k] - 10) <= hasil[k] <= DASAR[k] + 10 for k in DASAR)


def rencana(modal: int | None, menurut_aturan: int | None, *usulan: UsulanBobot, radius: int = 0):  # type: ignore[no-untyped-def]
    return rencana_dari_usulan(
        BriefTerurai(jenis_usaha="coffee_shop", modal_rupiah=modal),
        DASAR,
        Usulan(bobot=list(usulan), radius_analisis_m=radius),
        "llm",
        menurut_aturan,
    )


def test_pemangkasan_terlihat_di_alasannya() -> None:
    hasil = rencana(None, None, UsulanBobot(kunci="aktivitas", bobot=90, alasan="Dekat kampus"))
    (p,) = hasil.penyesuaian
    assert (p.dari, p.ke) == (30, 40)
    assert p.alasan.startswith("Dekat kampus. AI mengusulkan 90%, lalu dipangkas")


@pytest.mark.parametrize("alasan", ["Ada 5000 mahasiswa", "Lihat https://a.b", "", "a" * 201])
def test_alasan_yang_tidak_bisa_dipercaya_diganti(alasan: str) -> None:
    hasil = rencana(None, None, UsulanBobot(kunci="magnet", bobot=12, alasan=alasan))
    assert hasil.penyesuaian[0].alasan == "Disesuaikan dengan isi brief."


@pytest.mark.parametrize(
    ("diminta", "radius"), [(0, 500), (700, 500), (1200, 1000), (1800, 2000), (90_000, 2000)]
)
def test_radius_dibulatkan_ke_pilihan_terdekat(diminta: int, radius: int) -> None:
    assert rencana(None, None, radius=diminta).radius_analisis_m == radius


def test_modal_yang_dibaca_berbeda_ditampilkan() -> None:
    assert "Modalmu" not in rencana(150_000_000, 150_000_000).catatan
    assert "Modalmu dibaca Rp150.000.000" in rencana(150_000_000, None).catatan
    assert "tidak terbaca" in rencana(None, 150_000_000).catatan
