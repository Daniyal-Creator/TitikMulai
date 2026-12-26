"""Pencarian alamat dan nama tempat dari database sendiri."""

import re

from psycopg import AsyncConnection
from psycopg.rows import class_row
from pydantic import BaseModel

SINGKATAN = {"jl": "jalan", "jln": "jalan", "gg": "gang", "univ": "universitas", "st": "stasiun"}

# Tempat yang biasa dipakai orang sebagai patokan.
PENTING = ["kampus", "stasiun", "mal", "pasar", "attraction", "museum", "kelurahan"]


class Tempat(BaseModel):
    nama: str
    wilayah: str
    lat: float
    lon: float


async def cari_tempat(koneksi: AsyncConnection, q: str, batas: int = 6) -> list[Tempat]:
    """Tempat yang paling mirip, termasuk bila ada sedikit salah ketik."""
    kata = [SINGKATAN.get(k, k) for k in re.findall(r"[^\W_]+", q.lower())]
    teks = " ".join(kata)
    if len(teks) < 2:
        return []
    async with koneksi.cursor(row_factory=class_row(Tempat)) as kursor:
        await kursor.execute(
            """
            select nama, wilayah, st_y(geom) as lat, st_x(geom) as lon
            from tm.tempat
            where lower(nama) like '%%' || %(q)s || '%%' or %(q)s <%% lower(nama)
            order by lower(nama) in (%(q)s, 'jalan ' || %(q)s) desc,
                     lower(nama) like '%%' || %(q)s || '%%' desc,
                     jenis = any(%(penting)s) desc,
                     word_similarity(%(q)s, lower(nama)) desc, length(nama), wilayah
            limit %(batas)s
            """,
            {"q": teks, "batas": batas, "penting": PENTING},
        )
        return await kursor.fetchall()
