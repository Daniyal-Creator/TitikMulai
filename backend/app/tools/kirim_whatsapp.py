"""Pesan WhatsApp berisi tautan Laporan Lokasi, dan pengirimnya."""

import re
from typing import Any, Literal, Protocol
from uuid import uuid4

from app.tools.dasar import NAMA_JENIS, HasilTool

PANJANG_NAMA = 40


class HasilKirim(HasilTool):
    hasil: Literal["terkirim", "gagal", "belum_pasti"]
    id_pesan: str | None = None
    # Kalimat yang siap dibaca pengguna. Tidak boleh memuat nomor.
    alasan: str | None = None
    simulasi: bool = False

    def ringkas(self) -> str:
        if self.hasil == "terkirim":
            return (
                "Simulasi berhasil, tidak ada pesan yang benar-benar dikirim"
                if self.simulasi
                else "Pesan diterima layanan WhatsApp"
            )
        awal = "Pesan tidak terkirim" if self.hasil == "gagal" else "Status belum pasti"
        return f"{awal}. {self.alasan}" if self.alasan else awal


class Pengirim(Protocol):
    """Kembalikan "gagal" hanya bila pesannya pasti tidak terkirim. Selain itu lempar galat."""

    simulasi: bool

    async def kirim(self, nomor: str, pesan: str) -> HasilKirim: ...


class PengirimTiruan:
    """Tidak mengirim apa pun. Dipakai sampai layanan WhatsApp disambungkan."""

    simulasi = True

    async def kirim(self, nomor: str, pesan: str) -> HasilKirim:
        return HasilKirim(hasil="terkirim", id_pesan=f"tiruan-{uuid4()}", simulasi=True)


def normalkan_nomor(teks: str) -> str | None:
    """Nomor ponsel Indonesia dalam bentuk 628…, atau None bila tidak sah."""
    angka = re.sub(r"[\s().\-]", "", teks).removeprefix("+")
    # "+62 0812…" sering tertulis tanpa sengaja.
    angka = re.sub(r"^(620|62|0)", "", angka)
    return f"62{angka}" if re.fullmatch(r"8[0-9]{8,11}", angka) else None


def samarkan_nomor(nomor: str) -> str:
    return f"{nomor[:5]}****{nomor[-3:]}"


def rapikan_nama(teks: str) -> str | None:
    """Nama yang aman ditaruh di pesan, atau None bila tidak sah."""
    # Titik selalu diikuti spasi, supaya nama tidak bisa menjadi tautan seperti "situs.com".
    nama = " ".join(re.sub(r"\.(?=\S)", ". ", teks).split())
    if len(nama) > PANJANG_NAMA or not re.fullmatch(r"[^\W_](?:[^\W_]|[ .'’()\-])*", nama):
        return None
    return nama


def susun_pesan(nama: str, jenis_usaha: str, hasil: dict[str, Any], tautan: str) -> str:
    """Selain nama penerima, tidak ada teks bebas dari pengguna di dalam pesan."""
    blok = hasil["blok"]
    return (
        f"Halo {nama}, ini Laporan Lokasi dari TitikMulai.\n\n"
        f"Usaha: {NAMA_JENIS[jenis_usaha].capitalize()}\n"
        f"Lokasi: Kelurahan {blok['kelurahan']}, Kota Bogor (Blok {blok['kode']})\n"
        f"Skor Lokasi: {hasil['skor']}/100 ({hasil['label']})\n\n"
        f"Laporan lengkap (PDF):\n{tautan}\n\n"
        "Skor menilai kecocokan lokasi, bukan peluang usaha berhasil. "
        "Pesan ini dikirim atas permintaan pengguna TitikMulai."
    )
