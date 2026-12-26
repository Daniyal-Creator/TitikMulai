"""Membuat Laporan Lokasi dan tautannya."""

import asyncio
import secrets

from psycopg import AsyncConnection

from app.laporan import pdf
from app.laporan.isi import buat_html
from app.tools.dasar import HasilTool, baris


class LaporanDibuat(HasilTool):
    ukuran_kb: int

    def ringkas(self) -> str:
        return f"Laporan PDF siap, {self.ukuran_kb} KB"


async def buka_laporan(koneksi: AsyncConnection, token: str) -> bytes | None:
    """PDF dari hasil yang sudah terkunci, atau None bila tautannya tidak dikenal."""
    html = await buat_html(koneksi, token)
    # Di thread terpisah, supaya permintaan lain tidak ikut menunggu.
    return None if html is None else await asyncio.to_thread(pdf.jadi_pdf, html)


async def buat_laporan_pdf(koneksi: AsyncConnection, sesi_id: str) -> LaporanDibuat:
    """Tautannya hanya disimpan bila PDF-nya memang bisa dibuat. Aman diulang."""
    (laporan,) = await baris(
        koneksi,
        "insert into tm.laporan (token, sesi_id) values (%(token)s, %(sesi)s) "
        "on conflict (sesi_id) do update set sesi_id = excluded.sesi_id returning token",
        {"token": secrets.token_urlsafe(32), "sesi": sesi_id},
    )
    isi = await buka_laporan(koneksi, laporan["token"])
    assert isi is not None  # noqa: S101 - barisnya baru saja dibuat
    return LaporanDibuat(ukuran_kb=max(1, round(len(isi) / 1024)))
