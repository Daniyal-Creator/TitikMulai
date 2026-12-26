"""Pencarian tempat dan pemeriksaan Titik sebelum analisis dimulai."""

from typing import Annotated

from fastapi import APIRouter, Query
from pydantic import BaseModel, Field

from app.db.pool import Koneksi
from app.tools.cek_wilayah_layanan import HasilCek, cek_titik
from app.tools.geocode_titik import Tempat, cari_tempat

router = APIRouter(tags=["titik"])


class Titik(BaseModel):
    lat: float = Field(ge=-90, le=90)
    lon: float = Field(ge=-180, le=180)


@router.get("/tempat")
async def tempat(q: Annotated[str, Query(max_length=80)], koneksi: Koneksi) -> list[Tempat]:
    return await cari_tempat(koneksi, q)


@router.post("/titik/cek")
async def cek(titik: Titik, koneksi: Koneksi) -> HasilCek:
    return await cek_titik(koneksi, titik.lat, titik.lon)
