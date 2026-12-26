"""Menjalankan graf untuk satu sesi, dengan jaminan hanya satu server yang mengerjakannya.

Server live bisa dimatikan kapan saja. Hak mengerjakan sesi dicatat di database dengan batas
waktu yang terus diperpanjang. Bila servernya mati, haknya gugur dan sambungan berikutnya
melanjutkan dari checkpoint terakhir.
"""

import asyncio
import contextlib
import logging
from typing import Any
from uuid import uuid4

from langchain_core.runnables import RunnableConfig
from langgraph.graph.state import CompiledStateGraph
from langgraph.types import Command
from psycopg.rows import dict_row
from psycopg_pool import AsyncConnectionPool

from app.agen.kejadian import ubah_status

log = logging.getLogger(__name__)

# Status ketika agen, bukan pengguna, yang harus bekerja.
STATUS_KERJA = ("menyusun_rencana", "menganalisis", "membuat_laporan")
MASA_HAK_DETIK = 15


class Pelari:
    def __init__(self, pool: AsyncConnectionPool, graf: CompiledStateGraph) -> None:
        self.pool = pool
        self.graf = graf
        # Menyimpan acuan supaya tugas yang berjalan tidak dibuang.
        self.tugas: set[asyncio.Task[None]] = set()

    async def ambil(self, sesi_id: str) -> bool:
        """Mulai mengerjakan sesi bila belum ada yang mengerjakannya."""
        pekerja = str(uuid4())
        async with self.pool.connection() as koneksi:
            hasil = await koneksi.execute(
                "update tm.sesi set pekerja = %s, "
                "pekerja_sampai = now() + make_interval(secs => %s) "
                "where id = %s and status = any(%s) "
                "and (pekerja_sampai is null or pekerja_sampai < now())",
                (pekerja, MASA_HAK_DETIK, sesi_id, list(STATUS_KERJA)),
            )
            if hasil.rowcount == 0:
                return False
        tugas = asyncio.create_task(self._kerjakan(sesi_id, pekerja))
        self.tugas.add(tugas)
        tugas.add_done_callback(self.tugas.discard)
        return True

    async def tutup(self) -> None:
        for tugas in self.tugas:
            tugas.cancel()
        await asyncio.gather(*self.tugas, return_exceptions=True)

    async def _perpanjang(self, sesi_id: str, pekerja: str) -> None:
        while True:
            await asyncio.sleep(MASA_HAK_DETIK / 3)
            async with self.pool.connection() as koneksi:
                await koneksi.execute(
                    "update tm.sesi set pekerja_sampai = now() + make_interval(secs => %s) "
                    "where id = %s and pekerja = %s",
                    (MASA_HAK_DETIK, sesi_id, pekerja),
                )

    async def _kerjakan(self, sesi_id: str, pekerja: str) -> None:
        perpanjang = asyncio.create_task(self._perpanjang(sesi_id, pekerja))
        try:
            await self._jalankan_graf(sesi_id)
        except Exception:
            log.exception("Sesi %s gagal", sesi_id)
            await self._tandai_gagal(sesi_id)
        finally:
            perpanjang.cancel()
            with contextlib.suppress(Exception):
                async with self.pool.connection() as koneksi:
                    await koneksi.execute(
                        "update tm.sesi set pekerja = null, pekerja_sampai = null "
                        "where id = %s and pekerja = %s",
                        (sesi_id, pekerja),
                    )

    async def _jalankan_graf(self, sesi_id: str) -> None:
        async with (
            self.pool.connection() as koneksi,
            koneksi.cursor(row_factory=dict_row) as kursor,
        ):
            await kursor.execute(
                "select s.status, s.brief, s.blok, s.rencana from tm.sesi s where s.id = %s",
                (sesi_id,),
            )
            sesi = await kursor.fetchone()
        assert sesi is not None  # noqa: S101 - baru saja diambil haknya
        pengaturan: RunnableConfig = {
            "configurable": {"thread_id": sesi_id},
            "recursion_limit": 60,
        }
        keadaan = await self.graf.aget_state(pengaturan)
        masukan: Any
        if keadaan.interrupts:
            # Hak hanya diberikan setelah gerbangnya disetujui.
            masukan = Command(resume=sesi["rencana"])
        elif keadaan.next:
            masukan = None  # Lanjutkan dari checkpoint terakhir.
        else:
            masukan = {"sesi_id": sesi_id, "blok": sesi["blok"], "brief": sesi["brief"]}
        await self.graf.ainvoke(masukan, pengaturan)

    async def _tandai_gagal(self, sesi_id: str) -> None:
        async with self.pool.connection() as koneksi:
            for status in STATUS_KERJA:
                if await ubah_status(koneksi, sesi_id, status, "gagal", gagal_dari=status):
                    return
