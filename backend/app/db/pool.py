"""Kumpulan koneksi database yang dipakai bersama oleh semua permintaan."""

from collections.abc import AsyncIterator
from typing import Annotated, Any

from fastapi import Depends, Request
from psycopg import AsyncConnection
from psycopg.rows import DictRow, dict_row
from psycopg_pool import AsyncConnectionPool


def buat_pool(url: str) -> AsyncConnectionPool:
    # Server live bisa berjalan lebih dari satu, jadi jatah tiap server dibuat kecil.
    return AsyncConnectionPool(url, min_size=0, max_size=3, open=False, timeout=10)


async def _pakai_skema_tm(koneksi: AsyncConnection[Any]) -> None:
    await koneksi.execute("set search_path to tm, public")


def buat_pool_checkpoint(url: str) -> AsyncConnectionPool[AsyncConnection[DictRow]]:
    """LangGraph membutuhkan autocommit dan baris berbentuk dict."""
    return AsyncConnectionPool[AsyncConnection[DictRow]](
        url,
        min_size=0,
        max_size=2,
        open=False,
        timeout=10,
        kwargs={"autocommit": True, "prepare_threshold": 0, "row_factory": dict_row},
        configure=_pakai_skema_tm,
    )


async def _koneksi(request: Request) -> AsyncIterator[AsyncConnection]:
    pool: AsyncConnectionPool = request.app.state.pool
    async with pool.connection() as koneksi:
        yield koneksi


# Cakupan "function" menyimpan perubahan dan mengembalikan koneksi sebelum jawaban dikirim.
# Tanpa itu, browser bisa meminta data yang belum tersimpan, dan aliran log yang panjang
# menahan satu koneksi selama terbuka.
Koneksi = Annotated[AsyncConnection, Depends(_koneksi, scope="function")]
