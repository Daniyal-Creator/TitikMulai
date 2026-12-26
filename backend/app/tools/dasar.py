"""Bentuk bersama semua tool analisis."""

from dataclasses import dataclass
from typing import Any

from psycopg import AsyncConnection
from psycopg.rows import dict_row
from pydantic import BaseModel

RADIUS_KOMPETITOR_M = 500
RADIUS_KOMPETITOR_LUAS_M = 2000


@dataclass(frozen=True)
class Konteks:
    """Diisi kode dari sesi. AI tidak pernah menentukan nilai-nilai ini."""

    koneksi: AsyncConnection
    blok: str
    jenis_usaha: str
    bobot: dict[str, float]
    radius_analisis_m: int


class HasilTool(BaseModel):
    """Keluaran satu tool. `ringkas()` menjadi satu baris di log."""

    def ringkas(self) -> str:
        raise NotImplementedError


async def baris(koneksi: AsyncConnection, kueri: str, isi: dict[str, Any]) -> list[dict[str, Any]]:
    async with koneksi.cursor(row_factory=dict_row) as kursor:
        await kursor.execute(kueri.encode(), isi)
        return await kursor.fetchall()


def angka(nilai: float) -> str:
    """12345 menjadi "12.345"."""
    return f"{nilai:,.0f}".replace(",", ".")


def bulat(nilai: float) -> int:
    """Pembulatan biasa, sama dengan yang dipakai PostgreSQL di Peta Blok."""
    return int(nilai + 0.5)


NAMA_JENIS = {"coffee_shop": "coffee shop", "kedai_makanan": "kedai makanan"}
