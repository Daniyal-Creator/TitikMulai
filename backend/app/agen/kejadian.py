"""Log kejadian sesi. Ditulis ke database lebih dulu, lalu dialirkan ke browser."""

from typing import Any

from psycopg import AsyncConnection
from psycopg.types.json import Jsonb
from psycopg_pool import AsyncConnectionPool


async def catat_di(koneksi: AsyncConnection, sesi_id: str, tipe: str, isi: dict[str, Any]) -> None:
    """Catat dalam transaksi yang sudah berjalan."""
    await koneksi.execute(
        "insert into tm.kejadian (sesi_id, tipe, isi) values (%s, %s, %s)",
        (sesi_id, tipe, Jsonb(isi)),
    )


async def catat(pool: AsyncConnectionPool, sesi_id: str, tipe: str, isi: dict[str, Any]) -> None:
    async with pool.connection() as koneksi:
        await catat_di(koneksi, sesi_id, tipe, isi)


async def ubah_status(
    koneksi: AsyncConnection, sesi_id: str, dari: str, ke: str, **kolom: Any
) -> bool:
    """Pindahkan status secara atomik. False bila statusnya sudah tidak sama dengan `dari`."""
    if not kolom.keys() <= {"rencana", "hasil", "gagal_dari"}:
        raise ValueError(f"Kolom tidak dikenal: {kolom}")
    ubah = "".join(f", {nama} = %({nama})s" for nama in kolom)
    hasil = await koneksi.execute(
        f"update tm.sesi set status = %(ke)s{ubah} "  # noqa: S608 - nama kolom dari daftar tetap
        "where id = %(id)s and status = %(dari)s".encode(),
        {
            "id": sesi_id,
            "dari": dari,
            "ke": ke,
            **{n: Jsonb(v) if isinstance(v, dict) else v for n, v in kolom.items()},
        },
    )
    if hasil.rowcount == 0:
        return False
    await catat_di(koneksi, sesi_id, "status", {"status": ke})
    return True
