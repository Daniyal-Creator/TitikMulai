"""Sesi analisis."""

import asyncio
import hashlib
import json
import secrets
import time
from collections.abc import AsyncIterator
from datetime import datetime
from typing import Annotated, Any
from uuid import UUID

from fastapi import APIRouter, Depends, Header, Request
from fastapi.responses import StreamingResponse
from psycopg.rows import dict_row
from psycopg.types.json import Jsonb
from psycopg_pool import AsyncConnectionPool
from pydantic import BaseModel, StringConstraints

from app.agen.brief import BriefTerurai
from app.agen.kejadian import catat_di, ubah_status
from app.agen.kiriman import Kiriman, baca_kiriman, bereskan_macet
from app.agen.llm import Llm
from app.agen.pelari import STATUS_KERJA, Pelari
from app.agen.pembaca import baca_brief
from app.agen.rencana import PilihanPengguna, Rencana
from app.api.galat import Tolak
from app.api.kuota import boleh_pakai_ai, pakai_kuota
from app.api.titik import Titik
from app.db.pool import Koneksi
from app.inti.huff import Asumsi, Omzet
from app.tools.cek_wilayah_layanan import HasilCek, cek_titik
from app.tools.daftar import isi_selesai
from app.tools.estimasi_omzet import HasilOmzet, estimasi_omzet

router = APIRouter(prefix="/sesi", tags=["sesi"])


class SesiBaru(Titik):
    brief: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=500)]
    # Nama dari pencarian alamat, supaya hasil menyebut tempat yang dikenal pengguna.
    nama: Annotated[str, StringConstraints(strip_whitespace=True, max_length=120)] | None = None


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
async def buat(baru: SesiBaru, request: Request) -> SesiDibuat:
    pool: AsyncConnectionPool = request.app.state.pool
    llm: Llm = request.app.state.llm
    async with pool.connection() as koneksi:
        nama, blok = _tolak_titik(await cek_titik(koneksi, baru.lat, baru.lon))
        hasil = await koneksi.execute("select versi, isi -> 'bobot' from tm.parameter where aktif")
        parameter = await hasil.fetchone()
        if parameter is None:
            raise Tolak(503, "DATA_KOSONG", "Data Kota Bogor belum tersedia di server.")
        dengan_ai = llm.hidup and await boleh_pakai_ai(koneksi, request)
    # Koneksi dikembalikan dulu, karena jawaban AI bisa memakan beberapa detik.
    bacaan = await baca_brief(llm if dengan_ai else None, baru.brief, parameter[1])
    brief = bacaan.brief
    _tolak_brief(brief)
    nama = baru.nama or nama
    token = secrets.token_urlsafe(32)
    async with pool.connection() as koneksi:
        await pakai_kuota(koneksi, request)
        hasil = await koneksi.execute(
            """
            insert into tm.sesi (token_hash, status, versi_parameter, brief_teks, brief, titik,
                                 blok, titik_nama, mode_ai, usulan)
            values (%s, 'menyusun_rencana', %s, %s, %s,
                    st_setsrid(st_makepoint(%s, %s), 4326), %s, %s, %s, %s)
            returning id, status
            """,
            (
                hash_token(token),
                parameter[0],
                baru.brief,
                Jsonb(brief.model_dump()),
                baru.lon,
                baru.lat,
                blok,
                nama,
                bacaan.mode,
                Jsonb(bacaan.usulan.model_dump()) if bacaan.usulan else None,
            ),
        )
        baris = await hasil.fetchone()
        assert baris is not None  # noqa: S101 - dijamin "returning"
        await catat_di(
            koneksi,
            str(baris[0]),
            "tool_selesai",
            {
                "tool": "cek_wilayah_layanan",
                "masukan": {"lat": round(baru.lat, 5), "lon": round(baru.lon, 5)},
                "ringkas": f"Di dalam Kota Bogor dan bisa dinilai, Blok {blok}",
                "hasil": {"boleh": True, "blok": blok},
            },
        )
    return SesiDibuat(
        id=baris[0],
        token=token,
        status=baris[1],
        brief=brief,
        titik=TitikSesi(lat=baru.lat, lon=baru.lon, nama=nama, blok=blok),
    )


async def sesi_milik(
    id: UUID, koneksi: Koneksi, authorization: Annotated[str, Header()] = ""
) -> dict[str, Any]:
    """Baris sesi, hanya bila tokennya benar. Sesi yang tidak ada dibalas sama."""
    async with koneksi.cursor(row_factory=dict_row) as kursor:
        await kursor.execute(
            "select id::text, token_hash, status, brief_teks, brief, blok, titik_nama, rencana, "
            "hasil, gagal_dari, dibuat, st_y(titik) as lat, st_x(titik) as lon "
            "from tm.sesi where id = %s",
            (id,),
        )
        baris = await kursor.fetchone()
    token = authorization.removeprefix("Bearer ")
    if baris is None or not secrets.compare_digest(baris["token_hash"], hash_token(token)):
        raise Tolak(404, "SESI_TIDAK_ADA", "Analisis ini tidak ditemukan.")
    return baris


SesiMilik = Annotated[dict[str, Any], Depends(sesi_milik)]


class Kejadian(BaseModel):
    id: int
    tipe: str
    isi: dict[str, Any]
    dibuat: datetime


class SesiLengkap(BaseModel):
    id: UUID
    status: str
    brief_teks: str
    brief: BriefTerurai
    titik: TitikSesi
    rencana: Rencana | None
    hasil: dict[str, Any] | None
    # Jalur PDF, tersedia setelah laporannya berhasil dibuat.
    laporan: str | None
    # Nasib pengiriman WhatsApp, setelah pengguna memutuskan.
    kiriman: Kiriman | None
    kejadian: list[Kejadian]
    dibuat: datetime


async def _kejadian(koneksi: Any, sesi_id: str, sejak: int) -> list[Kejadian]:
    async with koneksi.cursor(row_factory=dict_row) as kursor:
        await kursor.execute(
            "select id, tipe, isi, dibuat from tm.kejadian "
            "where sesi_id = %s and id > %s order by id",
            (sesi_id, sejak),
        )
        return [Kejadian(**b) for b in await kursor.fetchall()]


@router.get("/{id}")
async def lihat(sesi: SesiMilik, koneksi: Koneksi) -> SesiLengkap:
    """Keadaan lengkap sesi, untuk memuat ulang halaman."""
    if sesi["status"] == "mengirim" and await bereskan_macet(koneksi, sesi["id"]):
        sesi = {**sesi, "status": "menunggu_aksi"}
    titik = TitikSesi(lat=sesi["lat"], lon=sesi["lon"], nama=sesi["titik_nama"], blok=sesi["blok"])
    kejadian = await _kejadian(koneksi, sesi["id"], 0)
    hasil = await koneksi.execute("select token from tm.laporan where sesi_id = %s", (sesi["id"],))
    token = await hasil.fetchone()
    laporan = f"/api/v1/laporan/{token[0]}.pdf" if token else None
    kiriman = await baca_kiriman(koneksi, sesi["id"])
    return SesiLengkap(**sesi, titik=titik, kejadian=kejadian, laporan=laporan, kiriman=kiriman)


class StatusSesi(BaseModel):
    status: str


@router.post("/{id}/rencana")
async def setujui_rencana(
    sesi: SesiMilik, pilihan: PilihanPengguna, koneksi: Koneksi
) -> StatusSesi:
    """Persetujuan Rencana. Analisis baru boleh berjalan setelah ini."""
    rencana = {**(sesi["rencana"] or {}), **pilihan.model_dump()}
    if not await ubah_status(
        koneksi, sesi["id"], "menunggu_rencana", "menganalisis", rencana=rencana
    ):
        raise Tolak(409, "STATUS_BERUBAH", "Rencana ini sudah diputuskan.")
    await koneksi.execute(
        "insert into tm.persetujuan (sesi_id, gerbang, keputusan, isi) "
        "values (%s, 'rencana', 'jalankan', %s)",
        (sesi["id"], Jsonb(pilihan.model_dump())),
    )
    return StatusSesi(status="menganalisis")


async def _hitung_ulang(sesi: dict[str, Any], asumsi: Asumsi, koneksi: Koneksi) -> HasilOmzet:
    # Analisis dari versi lama tidak punya omzet, jadi tidak bisa dilanjutkan.
    if sesi["status"] != "menunggu_asumsi" or "omzet" not in sesi["hasil"]:
        raise Tolak(409, "STATUS_BERUBAH", "Asumsi analisis ini tidak sedang menunggu keputusan.")
    return await estimasi_omzet(koneksi, sesi["id"], sesi["brief"]["jenis_usaha"], asumsi)


@router.post("/{id}/asumsi/pratinjau")
async def pratinjau_asumsi(sesi: SesiMilik, asumsi: Asumsi, koneksi: Koneksi) -> Omzet:
    """Hitung ulang omzet tanpa mengunci."""
    return await _hitung_ulang(sesi, asumsi, koneksi)


@router.post("/{id}/asumsi")
async def setujui_asumsi(sesi: SesiMilik, asumsi: Asumsi, koneksi: Koneksi) -> StatusSesi:
    """Persetujuan Asumsi. Omzet dihitung ulang di server, lalu dikunci."""
    mulai = time.perf_counter()
    omzet = await _hitung_ulang(sesi, asumsi, koneksi)
    masukan = asumsi.model_dump()
    tujuan = "membuat_laporan"
    if not await ubah_status(
        koneksi,
        sesi["id"],
        "menunggu_asumsi",
        tujuan,
        hasil={**sesi["hasil"], "asumsi": masukan, "omzet": omzet.model_dump()},
    ):
        raise Tolak(409, "STATUS_BERUBAH", "Asumsi ini sudah diputuskan.")
    await catat_di(
        koneksi,
        sesi["id"],
        "tool_selesai",
        isi_selesai("estimasi_omzet", masukan, omzet, round((time.perf_counter() - mulai) * 1000)),
    )
    await koneksi.execute(
        "insert into tm.persetujuan (sesi_id, gerbang, keputusan, isi) "
        "values (%s, 'asumsi', 'setuju', %s)",
        (sesi["id"], Jsonb(masukan)),
    )
    return StatusSesi(status=tujuan)


@router.post("/{id}/lanjut")
async def lanjutkan(sesi: SesiMilik, koneksi: Koneksi) -> StatusSesi:
    """Coba lagi sesi yang gagal, mulai dari langkah terakhir yang tersimpan."""
    tujuan = sesi["gagal_dari"]
    if tujuan is None or not await ubah_status(
        koneksi, sesi["id"], "gagal", tujuan, gagal_dari=None
    ):
        raise Tolak(409, "STATUS_BERUBAH", "Analisis ini tidak sedang gagal.")
    return StatusSesi(status=tujuan)


# Vercel memutus permintaan setelah 300 detik. Ditutup lebih dulu supaya frontend
# menyambung ulang dengan rapi.
LAMA_ALIRAN_DETIK = 270
JEDA_PING_DETIK = 15
JEDA_BACA_DETIK = 0.25


@router.get("/{id}/kejadian")
async def alirkan(
    request: Request,
    sesi: SesiMilik,
    last_event_id: Annotated[int, Header(ge=0)] = 0,
) -> StreamingResponse:
    """Alirkan log sesi, sekaligus kerjakan sesinya bila belum ada yang mengerjakan.

    Aliran ditutup saat agen berhenti di gerbang, supaya server tidak dibiarkan menunggu.
    """
    pool: AsyncConnectionPool = request.app.state.pool
    pelari: Pelari = request.app.state.pelari
    sesi_id: str = sesi["id"]

    async def aliran() -> AsyncIterator[str]:
        sejak = last_event_id
        mulai = ping = time.monotonic()
        yield ": tersambung\n\n"
        while time.monotonic() - mulai < LAMA_ALIRAN_DETIK:
            async with pool.connection() as koneksi:
                # Status dibaca sebelum kejadian, jadi kejadian terakhir tidak terlewat.
                hasil = await koneksi.execute(
                    "select status from tm.sesi where id = %s", (sesi_id,)
                )
                baris = await hasil.fetchone()
                kejadian = await _kejadian(koneksi, sesi_id, sejak)
                if baris is not None and baris[0] == "mengirim":
                    await bereskan_macet(koneksi, sesi_id)
            for k in kejadian:
                sejak = k.id
                isi = json.dumps({**k.isi, "waktu": k.dibuat.isoformat()}, ensure_ascii=False)
                yield f"id: {k.id}\nevent: {k.tipe}\ndata: {isi}\n\n"
                ping = time.monotonic()
            if baris is None or baris[0] not in (*STATUS_KERJA, "mengirim"):
                return
            await pelari.ambil(sesi_id)
            if time.monotonic() - ping > JEDA_PING_DETIK:
                yield ": ping\n\n"
                ping = time.monotonic()
            await asyncio.sleep(JEDA_BACA_DETIK)

    return StreamingResponse(
        aliran(),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache, no-transform", "X-Accel-Buffering": "no"},
    )
