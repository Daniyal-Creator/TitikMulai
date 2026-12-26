"""Menyusun HTML Laporan Lokasi dari hasil sesi yang sudah terkunci."""

from datetime import datetime
from pathlib import Path
from typing import Any
from zoneinfo import ZoneInfo

from jinja2 import Environment, FileSystemLoader, StrictUndefined
from psycopg import AsyncConnection

from app.laporan.peta import gambar_peta
from app.tools.dasar import NAMA_JENIS, angka, baris

BULAN = (
    "Januari Februari Maret April Mei Juni Juli Agustus September Oktober November Desember"
).split()

lingkungan = Environment(
    loader=FileSystemLoader(Path(__file__).parent / "templat"),
    # Brief dan nama tempat berasal dari pengguna, jadi selalu di-escape.
    autoescape=True,
    undefined=StrictUndefined,
    trim_blocks=True,
    lstrip_blocks=True,
)
lingkungan.filters["angka"] = angka
lingkungan.filters["rupiah"] = lambda n: f"Rp{angka(n)}"

KUERI_SESI = """
select s.brief_teks, s.brief, s.titik_nama, s.blok, s.hasil, s.rencana, l.dibuat,
       st_y(s.titik) as lat, st_x(s.titik) as lon
from tm.laporan l join tm.sesi s on s.id = l.sesi_id
where l.token = %(token)s
"""

CHECKLIST = [
    "Hitung orang dan kendaraan yang lewat pada jam buka, di hari kerja dan akhir pekan.",
    "Datangi semua pesaing dalam 500 m. Catat harga, jam ramai, dan perkiraan pembelinya.",
    "Coba sendiri akses dan parkirnya, termasuk saat hujan dan jam macet.",
    "Tanyakan peruntukan lahan dan izin usaha ke kelurahan atau dinas perizinan.",
    "Tanyakan harga sewa, lama kontrak, dan alasan penyewa sebelumnya pindah.",
    "Periksa air, listrik, saluran limbah, dan riwayat banjir.",
]


def tanggal(waktu: datetime) -> str:
    w = waktu.astimezone(ZoneInfo("Asia/Jakarta"))
    return f"{w.day} {BULAN[w.month - 1]} {w.year}"


async def buat_html(koneksi: AsyncConnection, token: str) -> str | None:
    """HTML laporan, atau None bila tokennya tidak dikenal."""
    ditemukan = await baris(koneksi, KUERI_SESI, {"token": token})
    if not ditemukan:
        return None
    sesi = ditemukan[0]
    hasil: dict[str, Any] = sesi["hasil"]
    jenis = sesi["brief"]["jenis_usaha"]
    checklist = list(CHECKLIST)
    if hasil["blok"]["status"] == "bersyarat":
        checklist.insert(
            0,
            f"Periksa langsung kondisi lahannya, karena Blok ini tercatat memuat "
            f"{', '.join(hasil['blok']['penyebab'])}.",
        )
    return lingkungan.get_template("laporan.html").render(
        nama=sesi["titik_nama"],
        blok=hasil["blok"],
        jenis=NAMA_JENIS[jenis],
        brief=sesi["brief_teks"],
        tanggal=tanggal(sesi["dibuat"]),
        hasil=hasil,
        radius=sesi["rencana"]["radius_analisis_m"],
        radius_cari=sesi["rencana"]["radius_cari_m"],
        checklist=checklist,
        # Aman tanpa escape: hanya berisi angka dan teks tetap dari kode sendiri.
        peta=await gambar_peta(
            koneksi,
            (sesi["lat"], sesi["lon"]),
            [(a["lat"], a["lon"]) for a in hasil["alternatif"]],
            jenis,
        ),
    )
