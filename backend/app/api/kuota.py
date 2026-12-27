"""Batas analisis dan pengiriman per hari."""

from datetime import datetime, time, timedelta
from zoneinfo import ZoneInfo

from fastapi import Request
from psycopg import AsyncConnection

from app.api.galat import Tolak
from app.config import pengaturan
from app.keamanan import baca_token_akun, jaringan, samarkan

JAKARTA = ZoneInfo("Asia/Jakarta")


async def _pakai(koneksi: AsyncConnection, kunci: str, batas: int) -> bool:
    """Tambah satu pemakaian hari ini. False bila batasnya sudah tercapai."""
    hasil = await koneksi.execute(
        """
        insert into tm.kuota as k (kunci, tanggal, jumlah)
        select %(kunci)s, %(hari)s, 1 where %(batas)s > 0
        on conflict (kunci, tanggal) do update set jumlah = k.jumlah + 1
        where k.jumlah < %(batas)s
        """,
        {"kunci": kunci, "hari": datetime.now(JAKARTA).date(), "batas": batas},
    )
    return hasil.rowcount == 1


async def pakai_kuota(koneksi: AsyncConnection, request: Request) -> None:
    """Catat satu analisis, atau tolak. Penolakan membatalkan seluruh transaksinya."""
    p = pengaturan()
    akun = baca_token_akun(request.headers.get("authorization", "").removeprefix("Bearer "))
    if akun:
        if not await _pakai(koneksi, f"akun:{akun}", p.kuota_demo):
            raise _habis(f"Akun demo sudah dipakai untuk {p.kuota_demo} analisis hari ini.")
        return
    pengunjung = request.headers.get("x-pengunjung", "")
    if pengunjung and not await _pakai(
        koneksi, f"pengunjung:{samarkan('pengunjung', pengunjung)}", p.kuota_pengunjung
    ):
        raise _habis(f"Kamu sudah memakai {p.kuota_pengunjung} analisis hari ini.")
    alamat = jaringan(request.client.host if request.client else "")
    if not await _pakai(koneksi, f"ip:{samarkan('ip', alamat)}", p.kuota_ip):
        raise _habis("Jaringan internet yang kamu pakai sudah mencapai batas analisis hari ini.")


async def boleh_pakai_ai(koneksi: AsyncConnection, request: Request) -> bool:
    """Catat satu pemakaian AI. False berarti analisisnya memakai rencana standar.

    Dihitung sebelum brief dibaca, supaya brief yang ditolak pun tidak bisa menghabiskan AI.
    """
    p = pengaturan()
    akun = baca_token_akun(request.headers.get("authorization", "").removeprefix("Bearer "))
    alamat = jaringan(request.client.host if request.client else "")
    if not akun and not await _pakai(koneksi, f"ai:{samarkan('ip', alamat)}", p.kuota_ip):
        return False
    return await _pakai(koneksi, "ai", p.kuota_ai)


async def pakai_kuota_kirim(koneksi: AsyncConnection, request: Request) -> None:
    """Catat satu pengiriman, supaya nomor tim tidak dipakai mengirim spam."""
    p = pengaturan()
    sisa = "Laporannya tetap bisa diunduh atau dibagikan lewat tautan."
    pengunjung = request.headers.get("x-pengunjung", "")
    if pengunjung and not await _pakai(
        koneksi, f"kirim:{samarkan('pengunjung', pengunjung)}", p.kuota_kirim_pengunjung
    ):
        raise _habis(f"Kamu sudah mengirim {p.kuota_kirim_pengunjung} pesan hari ini.", sisa)
    if not await _pakai(koneksi, "kirim", p.kuota_kirim_total):
        raise _habis("Batas pengiriman WhatsApp hari ini sudah tercapai.", sisa)


def _habis(awal: str, sisa: str = "Analisis yang sudah selesai tetap bisa dibuka.") -> Tolak:
    besok = datetime.now(JAKARTA).date() + timedelta(days=1)
    return Tolak(
        429,
        "KUOTA_HABIS",
        f"{awal} Kamu bisa mencoba lagi besok. {sisa}",
        coba_lagi=datetime.combine(besok, time(), JAKARTA),
    )
