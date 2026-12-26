"""Persetujuan Aksi: satu-satunya jalan pesan keluar dari sistem.

Pengiriman berjalan langsung di permintaan Kirim, bukan di graf agen, supaya tidak pernah
diulang dari checkpoint.
"""

import asyncio
import logging
import time
from typing import Annotated, Literal
from uuid import UUID

from fastapi import APIRouter, Header, Request
from psycopg import AsyncConnection
from psycopg_pool import AsyncConnectionPool
from pydantic import BaseModel, Field

from app.agen.kejadian import catat_di, ubah_status
from app.agen.kiriman import (
    ALASAN_BELUM_PASTI,
    BATAS_KIRIM_DETIK,
    Kiriman,
    catat_keputusan,
    selesaikan_kiriman,
)
from app.api.galat import Tolak
from app.api.kuota import pakai_kuota_kirim
from app.api.sesi import SesiMilik, StatusSesi, sesi_milik
from app.config import pengaturan
from app.db.pool import Koneksi
from app.tools.kirim_whatsapp import (
    PANJANG_NAMA,
    HasilKirim,
    Pengirim,
    normalkan_nomor,
    rapikan_nama,
    samarkan_nomor,
    susun_pesan,
)

log = logging.getLogger(__name__)
router = APIRouter(prefix="/sesi", tags=["sesi"])

MASA_PENERIMA_MENIT = 15


class PenerimaBaru(BaseModel):
    nama: Annotated[str, Field(max_length=200)]
    nomor: Annotated[str, Field(max_length=40)]


class Pratinjau(BaseModel):
    id: UUID
    nomor: str
    pesan: str
    simulasi: bool


async def buang_kedaluwarsa(koneksi: AsyncConnection) -> None:
    await koneksi.execute("delete from tm.penerima_sementara where kedaluwarsa < now()")


def _sudah_diputuskan() -> Tolak:
    return Tolak(409, "STATUS_BERUBAH", "Laporan ini tidak sedang menunggu keputusan kirim.")


@router.put("/{id}/penerima")
async def tinjau(
    sesi: SesiMilik, penerima: PenerimaBaru, koneksi: Koneksi, request: Request
) -> Pratinjau:
    """Simpan penerima sementara, lalu kembalikan pesan persis seperti yang akan dikirim."""
    nama = rapikan_nama(penerima.nama)
    if nama is None:
        raise Tolak(
            422,
            "NAMA_TIDAK_VALID",
            f"Isi nama penerima dengan huruf atau angka, paling panjang {PANJANG_NAMA} karakter.",
        )
    nomor = normalkan_nomor(penerima.nomor)
    if nomor is None:
        raise Tolak(
            422, "NOMOR_TIDAK_VALID", "Isi nomor ponsel Indonesia, misalnya 0812 3456 7890."
        )
    p = pengaturan()
    if p.wa_mode == "daftar_izin" and nomor not in map(
        normalkan_nomor, p.wa_daftar_izin.split(",")
    ):
        raise Tolak(
            403,
            "NOMOR_TIDAK_DIIZINKAN",
            "Saat ini pesan hanya bisa dikirim ke nomor tim. Bagikan laporan lewat tautan.",
        )
    await buang_kedaluwarsa(koneksi)
    hasil = await koneksi.execute("select token from tm.laporan where sesi_id = %s", (sesi["id"],))
    laporan = await hasil.fetchone()
    if sesi["status"] != "menunggu_aksi" or laporan is None:
        raise _sudah_diputuskan()
    pesan = susun_pesan(
        nama,
        sesi["brief"]["jenis_usaha"],
        sesi["hasil"],
        f"{p.alamat_publik}/api/v1/laporan/{laporan[0]}.pdf",
    )
    # Status dikunci sebentar, supaya nomor tidak tersimpan setelah keputusannya dibuat.
    hasil = await koneksi.execute(
        """
        insert into tm.penerima_sementara as p (sesi_id, nomor, pesan, kedaluwarsa)
        select id, %(nomor)s, %(pesan)s, now() + make_interval(mins => %(menit)s)
        from tm.sesi where id = %(id)s and status = 'menunggu_aksi' for share
        on conflict (sesi_id) do update set nomor = excluded.nomor, pesan = excluded.pesan,
          kedaluwarsa = excluded.kedaluwarsa, pratinjau_id = gen_random_uuid()
        returning pratinjau_id
        """,
        {"id": sesi["id"], "nomor": nomor, "pesan": pesan, "menit": MASA_PENERIMA_MENIT},
    )
    baris = await hasil.fetchone()
    if baris is None:
        raise _sudah_diputuskan()
    pengirim: Pengirim = request.app.state.pengirim
    return Pratinjau(id=baris[0], nomor=nomor, pesan=pesan, simulasi=pengirim.simulasi)


class Kirim(BaseModel):
    keputusan: Literal["kirim"]
    # Pratinjau yang sedang dilihat pengguna. Pesan lain tidak akan terkirim.
    pratinjau_id: UUID


class Batal(BaseModel):
    keputusan: Literal["batal"]


@router.post("/{id}/aksi")
async def putuskan(
    id: UUID,
    aksi: Annotated[Kirim | Batal, Field(discriminator="keputusan")],
    request: Request,
    authorization: Annotated[str, Header()] = "",
) -> StatusSesi:
    """Persetujuan Aksi. Batal bersifat final, dan setiap pratinjau hanya bisa dikirim sekali."""
    pool: AsyncConnectionPool = request.app.state.pool
    pengirim: Pengirim = request.app.state.pengirim
    # Koneksi dikembalikan sebelum pengirim dipanggil, karena jawabannya bisa lama.
    async with pool.connection() as koneksi:
        sesi_id: str = (await sesi_milik(id, koneksi, authorization))["id"]
        if isinstance(aksi, Batal):
            return await _batalkan(koneksi, sesi_id)
        nomor, pesan = await _mulai_kirim(koneksi, sesi_id, aksi.pratinjau_id, request)
    mulai = time.perf_counter()
    try:
        async with asyncio.timeout(BATAS_KIRIM_DETIK):
            hasil = await pengirim.kirim(nomor, pesan)
    except Exception as galat:
        # Hanya jenis galatnya yang ditulis, karena teksnya bisa memuat nomor penerima.
        log.error("Pengiriman sesi %s belum pasti: %s", sesi_id, type(galat).__name__)
        hasil = HasilKirim(
            hasil="belum_pasti", alasan=ALASAN_BELUM_PASTI, simulasi=pengirim.simulasi
        )
    durasi_ms = round((time.perf_counter() - mulai) * 1000)
    async with pool.connection() as koneksi:
        await selesaikan_kiriman(koneksi, sesi_id, samarkan_nomor(nomor), hasil, durasi_ms)
    return StatusSesi(status="selesai" if hasil.hasil == "terkirim" else "menunggu_aksi")


async def _batalkan(koneksi: AsyncConnection, sesi_id: str) -> StatusSesi:
    if not await ubah_status(koneksi, sesi_id, "menunggu_aksi", "selesai"):
        raise _sudah_diputuskan()
    await koneksi.execute("delete from tm.penerima_sementara where sesi_id = %s", (sesi_id,))
    await catat_keputusan(koneksi, sesi_id, Kiriman(hasil="batal"))
    return StatusSesi(status="selesai")


async def _mulai_kirim(
    koneksi: AsyncConnection, sesi_id: str, pratinjau_id: UUID, request: Request
) -> tuple[str, str]:
    """Kunci keputusan dan ambil penerimanya sekaligus. Penolakan membatalkan semuanya."""
    if not await ubah_status(koneksi, sesi_id, "menunggu_aksi", "mengirim"):
        raise _sudah_diputuskan()
    # Dihapus sebelum dikirim, jadi nomor tidak tertinggal walaupun server mati di tengah jalan.
    hasil = await koneksi.execute(
        "delete from tm.penerima_sementara "
        "where sesi_id = %s and pratinjau_id = %s and kedaluwarsa > now() "
        "returning nomor, pesan",
        (sesi_id, pratinjau_id),
    )
    baris = await hasil.fetchone()
    if baris is None:
        raise Tolak(
            409, "PRATINJAU_TIDAK_BERLAKU", "Pratinjau ini sudah tidak berlaku. Lihat lagi dulu."
        )
    await pakai_kuota_kirim(koneksi, request)
    nomor_samar = samarkan_nomor(baris[0])
    await catat_keputusan(
        koneksi,
        sesi_id,
        Kiriman(hasil="mengirim", nomor=nomor_samar, simulasi=request.app.state.pengirim.simulasi),
    )
    await catat_di(
        koneksi,
        sesi_id,
        "tool_mulai",
        {"tool": "kirim_whatsapp", "masukan": {"nomor": nomor_samar}},
    )
    return baris[0], baris[1]
