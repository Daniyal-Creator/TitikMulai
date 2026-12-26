"""Rumus Skor Kecocokan Lokasi (PRD 9.1). Tidak mengenal database, AI, maupun web."""

from collections.abc import Mapping

import numpy as np
from numpy.typing import NDArray

Angka = NDArray[np.float64]

FAKTOR = ("aktivitas", "kompetitor", "penduduk", "daya_beli", "akses", "magnet")


def persentil(nilai: Angka) -> Angka:
    """Persentase Blok lain yang nilainya lebih kecil, 0 sampai 100."""
    if len(nilai) < 2:
        return np.zeros(len(nilai))
    return np.searchsorted(np.sort(nilai), nilai, side="left") * 100 / (len(nilai) - 1)


def nilai_kompetitor(
    kepadatan: Angka, p1: float = 60, p2: float = 80, kosong: float = 40, jenuh: float = 20
) -> Angka:
    """Bentuk lonceng: naik dari `kosong` ke 100 di p1, datar sampai p2, lalu turun ke `jenuh`."""
    p = persentil(kepadatan)
    ada = kepadatan > 0
    if not ada.any():
        return np.full(len(kepadatan), kosong, dtype=np.float64)
    # Persentil terkecil di antara Blok yang punya kompetitor menjadi awal bagian naik.
    p0 = p[ada].min()
    naik = kosong + (100 - kosong) * (p - p0) / (p1 - p0) if p0 < p1 else np.full(len(p), 100.0)
    turun = 100 - (100 - jenuh) * (p - p2) / (100 - p2)
    return np.where(~ada, kosong, np.where(p < p1, naik, np.where(p <= p2, 100.0, turun)))


def skor_total(nilai: Mapping[str, Angka], bobot: Mapping[str, float]) -> Angka:
    """Jumlah nilai Faktor dikali bobotnya. Bobot berupa persen dan totalnya harus 100."""
    if set(bobot) != set(FAKTOR) or abs(sum(bobot.values()) - 100) > 0.01:
        raise ValueError("Bobot harus memuat enam Faktor dengan total 100.")
    return np.sum([nilai[f] * bobot[f] / 100 for f in FAKTOR], axis=0)


def label_skor(skor: float) -> str:
    """Label ditentukan dari skor yang sudah dibulatkan."""
    bulat = round(skor)
    if bulat >= 90:
        return "Sangat cocok"
    if bulat >= 60:
        return "Cocok"
    if bulat >= 40:
        return "Cocok dengan catatan"
    return "Kurang cocok"
