"""Aplikasi FastAPI TitikMulai."""

from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

import psycopg
from fastapi import APIRouter, FastAPI, HTTPException, Request
from fastapi.middleware.gzip import GZipMiddleware
from langgraph.checkpoint.postgres.aio import AsyncPostgresSaver
from psycopg_pool import PoolTimeout

from app.agen.graf import buat_graf
from app.agen.llm import buat_llm
from app.agen.pelari import Pelari
from app.api import akun, kirim, laporan, peta, sesi, titik
from app.api.galat import Tolak, balas_tolak
from app.config import pengaturan
from app.db.pool import buat_pool, buat_pool_checkpoint
from app.tools.kirim_whatsapp import buat_pengirim


@asynccontextmanager
async def siklus_hidup(app: FastAPI) -> AsyncIterator[None]:
    url = pengaturan().database_url
    async with buat_pool(url) as pool, buat_pool_checkpoint(url) as pool_checkpoint:
        llm = buat_llm(pengaturan())
        pelari = Pelari(pool, buat_graf(pool, AsyncPostgresSaver(pool_checkpoint), llm))
        app.state.pool = pool
        app.state.pelari = pelari
        app.state.llm = llm
        app.state.pengirim = buat_pengirim(pengaturan())
        yield
        await pelari.tutup()
        await llm.tutup()


app = FastAPI(
    title="TitikMulai",
    lifespan=siklus_hidup,
    docs_url="/api/docs",
    redoc_url=None,
    openapi_url="/api/openapi.json",
)
app.add_exception_handler(Tolak, balas_tolak)
app.add_middleware(GZipMiddleware, minimum_size=1000)

v1 = APIRouter(prefix="/api/v1")
v1.include_router(peta.router)
v1.include_router(titik.router)
v1.include_router(sesi.router)
v1.include_router(kirim.router)
v1.include_router(akun.router)
v1.include_router(laporan.router)


@v1.get("/sehat", tags=["sistem"])
async def sehat(request: Request) -> dict[str, int | str]:
    """Memastikan database bisa dihubungi dan sudah terisi."""
    try:
        async with request.app.state.pool.connection() as koneksi:
            hasil = await koneksi.execute("select versi from tm.parameter where aktif")
            baris = await hasil.fetchone()
            # Dipanggil rutin oleh pemantau, jadi nomor yang ditinggalkan ikut terhapus.
            await kirim.buang_kedaluwarsa(koneksi)
    except (psycopg.Error, PoolTimeout) as galat:
        raise HTTPException(503, "Database tidak bisa dihubungi.") from galat
    if baris is None:
        raise HTTPException(503, "Database belum diisi. Jalankan `npm run data`.")
    return {"status": "sehat", "versi_parameter": baris[0]}


app.include_router(v1)
