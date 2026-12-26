"""Estimasi Omzet dengan model Huff (PRD 9.2). Tidak mengenal database, AI, maupun web."""

from collections.abc import Mapping, Sequence
from typing import Annotated, Any, Literal

import numpy as np
from pydantic import BaseModel, Field

from app.inti.skor import Angka

DayaTarik = Literal["kecil", "sedang", "besar"]
PEMBULATAN = 100_000


class Asumsi(BaseModel):
    """Asumsi yang boleh diubah pengguna di Persetujuan Asumsi."""

    daya_tarik: DayaTarik
    porsi_siang: Annotated[float, Field(ge=0, le=1)]
    belanja_per_orang: Annotated[int, Field(ge=1_000, le=5_000_000)]
    harga_per_transaksi: Annotated[int, Field(ge=1_000, le=1_000_000)]


class Omzet(BaseModel):
    """Rupiah per bulan. Transaksi per hari dihitung dari skenario moderat."""

    pesimis: int
    moderat: int
    optimis: int
    transaksi_hari: int


def daya_tarik_bawaan(modal: int | None, ambang: Sequence[int]) -> DayaTarik:
    """Skala toko dari modal. Modal yang tidak disebut dianggap sedang."""
    if modal is None:
        return "sedang"
    if modal < ambang[0]:
        return "kecil"
    return "sedang" if modal <= ambang[1] else "besar"


def _tarikan(blok: Angka, titik: Angka, lam: float, jarak_min: float) -> Angka:
    """1 / jarak^lambda dari setiap Blok ke setiap titik."""
    jarak = np.hypot(blok[:, None, 0] - titik[None, :, 0], blok[:, None, 1] - titik[None, :, 1])
    return np.maximum(jarak, jarak_min) ** -lam


def saingan_per_blok(blok: Angka, toko: Angka, lam: float, jarak_min: float) -> Angka:
    """Jumlah tarikan semua kompetitor di setiap Blok. Daya tarik kompetitor seragam, yaitu 1."""
    return _tarikan(blok, toko, lam, jarak_min).sum(axis=1)


def hitung_omzet(
    titik: tuple[float, float],
    blok: Angka,
    penduduk: Angka,
    populasi_siang: Angka,
    saingan: Mapping[float, Angka],
    asumsi: Asumsi,
    par: Mapping[str, Any],
    pesaing_tak_tercatat: float = 0,
) -> Omzet:
    """Tiga skenario omzet bulanan.

    Lambda yang lebih besar bisa menaikkan atau menurunkan omzet, tergantung letak toko.
    Karena itu pesimis dan optimis diambil dari semua lambda, bukan dari satu arah.

    `pesaing_tak_tercatat` adalah jumlah usaha sejenis yang dianggap selalu ada di dekat setiap
    pembeli walaupun tidak tercatat di peta. Nol berarti rumus Huff apa adanya.
    """
    a = par["daya_tarik"][asumsi.daya_tarik]
    pembeli = penduduk + populasi_siang * asumsi.porsi_siang
    jarak_tak_tercatat = par["pesaing_tak_tercatat"]["jarak_m"]
    omzet = {}
    for lam, tercatat in saingan.items():
        lain = tercatat + pesaing_tak_tercatat * jarak_tak_tercatat**-lam
        saya = a * _tarikan(blok, np.array([titik]), lam, par["jarak_min_m"])[:, 0]
        omzet[lam] = float((saya / (saya + lain) * pembeli).sum()) * asumsi.belanja_per_orang

    def bulatkan(nilai: float) -> int:
        return round(nilai / PEMBULATAN) * PEMBULATAN

    pengali = par["pengali_belanja"]
    moderat = omzet[par["lambda_moderat"]] * pengali["moderat"]
    return Omzet(
        pesimis=bulatkan(min(omzet.values()) * pengali["pesimis"]),
        moderat=bulatkan(moderat),
        optimis=bulatkan(max(omzet.values()) * pengali["optimis"]),
        transaksi_hari=round(moderat / asumsi.harga_per_transaksi / par["hari_buka"]),
    )
