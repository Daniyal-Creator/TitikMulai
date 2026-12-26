"""Model Huff dicocokkan dengan rumus acuan di Tech Spec bagian 7."""

import numpy as np
import pytest

from app.inti.huff import Asumsi, daya_tarik_bawaan, hitung_omzet, saingan_per_blok

OMZET = {
    "lambda": [1.5, 2.0, 2.5],
    "lambda_moderat": 2.0,
    "pengali_belanja": {"pesimis": 0.75, "moderat": 1.0, "optimis": 1.25},
    "daya_tarik": {"kecil": 0.6, "sedang": 1.0, "besar": 1.6},
    "hari_buka": 30,
    "jarak_min_m": 125,
    "pesaing_tak_tercatat": {"jarak_m": 250},
}
ASUMSI = Asumsi(
    daya_tarik="sedang", porsi_siang=0.3, belanja_per_orang=40_000, harga_per_transaksi=25_000
)
acak = np.random.default_rng(7)
BLOK = acak.uniform(0, 5000, (60, 2))
TOKO = acak.uniform(0, 5000, (25, 2))
PENDUDUK = acak.uniform(0, 2000, 60)
SIANG = acak.uniform(0, 3000, 60)
TITIK = (2500.0, 2500.0)


def acuan(a: float, belanja: float, lam: float) -> float:
    def d(p: np.ndarray | tuple[float, float], q: np.ndarray | tuple[float, float]) -> float:
        return max(125, float(np.hypot(p[0] - q[0], p[1] - q[1])))

    total = 0.0
    for blok, penduduk, siang in zip(BLOK, PENDUDUK, SIANG, strict=True):
        saya = a / d(blok, TITIK) ** lam
        lain = sum(1 / d(blok, toko) ** lam for toko in TOKO)
        total += saya / (saya + lain) * (penduduk + siang * 0.3) * belanja
    return total


def hitung(
    asumsi: Asumsi = ASUMSI, toko: np.ndarray = TOKO, tak_tercatat: float = 0
) -> dict[str, int]:
    saingan = {lam: saingan_per_blok(BLOK, toko, lam, 125) for lam in OMZET["lambda"]}
    return hitung_omzet(
        TITIK, BLOK, PENDUDUK, SIANG, saingan, asumsi, OMZET, tak_tercatat
    ).model_dump()


def test_sama_dengan_rumus_acuan() -> None:
    hasil = hitung()
    semua = [acuan(1.0, 40_000, lam) for lam in (1.5, 2.0, 2.5)]
    assert hasil["pesimis"] == pytest.approx(min(semua) * 0.75, abs=50_000)
    assert hasil["moderat"] == pytest.approx(semua[1], abs=50_000)
    assert hasil["optimis"] == pytest.approx(max(semua) * 1.25, abs=50_000)
    assert all(hasil[k] % 100_000 == 0 for k in ("pesimis", "moderat", "optimis"))
    assert hasil["transaksi_hari"] == pytest.approx(semua[1] / 25_000 / 30, abs=1)


def test_urutan_rentang_dan_arah_setiap_asumsi() -> None:
    dasar = hitung()
    assert dasar["pesimis"] < dasar["moderat"] < dasar["optimis"]
    for ubah in ({"daya_tarik": "besar"}, {"porsi_siang": 0.6}, {"belanja_per_orang": 80_000}):
        assert hitung(ASUMSI.model_copy(update=ubah))["moderat"] > dasar["moderat"]
    mahal = hitung(ASUMSI.model_copy(update={"harga_per_transaksi": 50_000}))
    assert mahal["moderat"] == dasar["moderat"]
    assert mahal["transaksi_hari"] < dasar["transaksi_hari"]


def test_tanpa_pesaing_semua_pembeli_datang() -> None:
    hasil = hitung(toko=np.empty((0, 2)))
    assert hasil["moderat"] == pytest.approx(((PENDUDUK + SIANG * 0.3) * 40_000).sum(), abs=50_000)


@pytest.mark.parametrize(
    ("modal", "hasil"),
    [
        (None, "sedang"),
        (0, "kecil"),
        (49_999_999, "kecil"),
        (50_000_000, "sedang"),
        (200_000_000, "sedang"),
        (200_000_001, "besar"),
    ],
)
def test_daya_tarik_bawaan(modal: int | None, hasil: str) -> None:
    assert daya_tarik_bawaan(modal, (50_000_000, 200_000_000)) == hasil


def test_pesaing_tak_tercatat_menahan_toko_tunggal() -> None:
    """Tanpa koreksi, toko sendirian mendapat semua pembeli sejauh apa pun."""
    sendiri = np.empty((0, 2))
    urut = [hitung(toko=sendiri, tak_tercatat=n)["moderat"] for n in (0, 1, 5)]
    assert urut[0] > urut[1] > urut[2] > 0
