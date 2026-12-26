"""Kumpulan koneksi database yang dipakai bersama oleh semua permintaan."""

from collections.abc import AsyncIterator
from typing import Annotated

from fastapi import Depends, Request
from psycopg import AsyncConnection
from psycopg_pool import AsyncConnectionPool


def buat_pool(url: str) -> AsyncConnectionPool:
    # Server live bisa berjalan lebih dari satu, jadi jatah tiap server dibuat kecil.
    return AsyncConnectionPool(url, min_size=0, max_size=5, open=False, timeout=10)


async def _koneksi(request: Request) -> AsyncIterator[AsyncConnection]:
    pool: AsyncConnectionPool = request.app.state.pool
    async with pool.connection() as koneksi:
        yield koneksi


Koneksi = Annotated[AsyncConnection, Depends(_koneksi)]
