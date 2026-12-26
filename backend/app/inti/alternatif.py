"""Pemilihan Titik Alternatif."""

from collections.abc import Iterable
from math import hypot

# Kode Blok, skor, dan koordinat pusatnya dalam meter.
Kandidat = tuple[str, float, float, float]


def pilih_berjauhan(kandidat: Iterable[Kandidat], jumlah: int, jarak_m: float) -> list[Kandidat]:
    """Ambil skor tertinggi yang saling berjarak minimal `jarak_m`, supaya tidak bertetangga."""
    terpilih: list[Kandidat] = []
    for k in sorted(kandidat, key=lambda k: -k[1]):
        if len(terpilih) == jumlah:
            break
        if all(hypot(k[2] - t[2], k[3] - t[3]) >= jarak_m for t in terpilih):
            terpilih.append(k)
    return terpilih
