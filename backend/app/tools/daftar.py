"""Daftar tool analisis dan pembungkus yang mencatat setiap panggilannya."""

import logging
import time
from collections.abc import Awaitable, Callable
from typing import Any

from psycopg import AsyncConnection
from psycopg_pool import AsyncConnectionPool

from app.agen.kejadian import catat
from app.tools.cari_kompetitor import cari_kompetitor
from app.tools.cari_pusat_aktivitas import cari_pusat_aktivitas
from app.tools.cari_titik_alternatif import cari_titik_alternatif
from app.tools.dasar import HasilTool
from app.tools.hitung_akses import hitung_akses
from app.tools.hitung_skor import hitung_skor
from app.tools.klasifikasi_blok import klasifikasi_blok
from app.tools.query_penduduk import query_penduduk

log = logging.getLogger(__name__)

TOOL: dict[str, Callable[..., Awaitable[HasilTool]]] = {
    "query_penduduk": query_penduduk,
    "cari_pusat_aktivitas": cari_pusat_aktivitas,
    "cari_kompetitor": cari_kompetitor,
    "hitung_akses": hitung_akses,
    "klasifikasi_blok": klasifikasi_blok,
    "hitung_skor": hitung_skor,
    "cari_titik_alternatif": cari_titik_alternatif,
}

PERCOBAAN = 2


def isi_selesai(
    nama: str, masukan: dict[str, Any], hasil: HasilTool, durasi_ms: int
) -> dict[str, Any]:
    """Isi baris log untuk tool yang berhasil."""
    return {
        "tool": nama,
        "masukan": masukan,
        "ringkas": hasil.ringkas(),
        "durasi_ms": durasi_ms,
        "hasil": hasil.model_dump(),
    }


async def jalankan_tool(
    pool: AsyncConnectionPool,
    sesi_id: str,
    nama: str,
    masukan: dict[str, Any],
    kerjakan: Callable[[AsyncConnection], Awaitable[HasilTool]],
) -> dict[str, Any]:
    """Jalankan tool, catat ke log, dan ulangi sekali bila gagal. Semua tool hanya membaca."""
    await catat(pool, sesi_id, "tool_mulai", {"tool": nama, "masukan": masukan})
    for percobaan in range(1, PERCOBAAN + 1):
        mulai = time.perf_counter()
        try:
            async with pool.connection() as koneksi:
                hasil = await kerjakan(koneksi)
        except Exception:
            log.exception("Tool %s gagal di sesi %s", nama, sesi_id)
            await catat(
                pool,
                sesi_id,
                "tool_gagal",
                {
                    "tool": nama,
                    "masukan": masukan,
                    "ringkas": f"Percobaan {percobaan} dari {PERCOBAAN} gagal",
                },
            )
            if percobaan == PERCOBAAN:
                raise
            continue
        durasi_ms = round((time.perf_counter() - mulai) * 1000)
        await catat(pool, sesi_id, "tool_selesai", isi_selesai(nama, masukan, hasil, durasi_ms))
        return hasil.model_dump()
    raise AssertionError("tidak tercapai")
