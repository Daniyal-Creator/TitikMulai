"""Sesi analisis."""

import hashlib
import secrets
from typing import Annotated
from uuid import UUID

from fastapi import APIRouter
from psycopg.types.json import Jsonb
from pydantic import BaseModel, StringConstraints

from app.agen.brief import BriefTerurai, urai_dengan_aturan
from app.api.galat import Tolak
from app.api.titik import Titik
from app.db.pool import Koneksi
from app.tools.cek_wilayah_layanan import HasilCek, cek_titik

router = APIRouter(prefix="/sesi", tags=["sesi"])


class SesiBaru(Titik):
    brief: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=500)]


class TitikSesi(Titik):
    nama: str
    blok: str


class SesiDibuat(BaseModel):
    id: UUID
    token: str
    status: str
    brief: BriefTerurai
    titik: TitikSesi


def hash_token(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


def _tolak_brief(brief: BriefTerurai) -> None:
    if brief.jenis_usaha == "tidak_disebut":
        raise Tolak(
            422,
            "BRIEF_KURANG",
            "Usaha apa yang ingin kamu buka: coffee shop atau kedai makanan?",
        )
    if brief.jenis_usaha == "tidak_didukung":
        jenis = (brief.jenis_disebut or "jenis usaha ini").capitalize()
        raise Tolak(
            422,
            "JENIS_TIDAK_DIDUKUNG",
            f"{jenis} belum didukung. Saat ini TitikMulai baru bisa menilai coffee shop "
            "dan kedai makanan.",
        )


def _tolak_titik(hasil: HasilCek) -> tuple[str, str]:
    """Kembalikan nama dan Blok Titik, atau tolak beserta penggantinya."""
    if not hasil.boleh or hasil.nama is None or hasil.blok is None:
        raise Tolak(
            422,
            hasil.kode or "DI_LUAR_WILAYAH",
            hasil.pesan or "Titik ini tidak bisa dinilai.",
            penyebab=hasil.penyebab,
            titik_terdekat=hasil.titik_terdekat,
        )
    return hasil.nama, hasil.blok


@router.post("", status_code=201)
async def buat(baru: SesiBaru, koneksi: Koneksi) -> SesiDibuat:
    brief = urai_dengan_aturan(baru.brief)
    _tolak_brief(brief)
    nama, blok = _tolak_titik(await cek_titik(koneksi, baru.lat, baru.lon))
    token = secrets.token_urlsafe(32)
    hasil = await koneksi.execute(
        """
        insert into tm.sesi (token_hash, status, versi_parameter, brief_teks, brief, titik, blok)
        select %s, 'menyusun_rencana', versi, %s, %s,
               st_setsrid(st_makepoint(%s, %s), 4326), %s
        from tm.parameter where aktif
        returning id, status
        """,
        (
            hash_token(token),
            baru.brief,
            Jsonb(brief.model_dump()),
            baru.lon,
            baru.lat,
            blok,
        ),
    )
    baris = await hasil.fetchone()
    if baris is None:
        raise Tolak(503, "DATA_KOSONG", "Data Kota Bogor belum tersedia di server.")
    return SesiDibuat(
        id=baris[0],
        token=token,
        status=baris[1],
        brief=brief,
        titik=TitikSesi(lat=baru.lat, lon=baru.lon, nama=nama, blok=blok),
    )
