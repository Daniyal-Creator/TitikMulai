"""Keputusan Persetujuan Aksi dan nasib pengirimannya, tanpa nomor lengkap penerima."""

from typing import Any, Literal

from psycopg import AsyncConnection
from psycopg.types.json import Jsonb
from pydantic import BaseModel

from app.agen.kejadian import catat_di, ubah_status
from app.tools.kirim_whatsapp import HasilKirim

# Pengiriman dihentikan jauh sebelum dianggap macet, jadi keduanya tidak pernah bertabrakan.
BATAS_KIRIM_DETIK = 20
BATAS_MACET_DETIK = 60
ALASAN_BELUM_PASTI = (
    "Layanan WhatsApp tidak memberi kepastian, jadi pesannya mungkin sudah sampai. "
    "Tanyakan dulu ke penerima sebelum mengirim lagi."
)


class Kiriman(BaseModel):
    hasil: Literal["mengirim", "terkirim", "gagal", "belum_pasti", "batal"]
    # Selalu disamarkan, misalnya 62812****403.
    nomor: str | None = None
    alasan: str | None = None
    simulasi: bool = False


async def baca_kiriman(koneksi: AsyncConnection, sesi_id: str) -> Kiriman | None:
    hasil = await koneksi.execute(
        "select isi from tm.persetujuan where sesi_id = %s and gerbang = 'aksi'", (sesi_id,)
    )
    baris = await hasil.fetchone()
    return Kiriman(**baris[0]) if baris else None


async def catat_keputusan(koneksi: AsyncConnection, sesi_id: str, kiriman: Kiriman) -> None:
    """Berbeda dari dua gerbang lain, pengiriman yang gagal boleh diputuskan lagi."""
    await koneksi.execute(
        "insert into tm.persetujuan (sesi_id, gerbang, keputusan, isi) "
        "values (%s, 'aksi', %s, %s) on conflict (sesi_id, gerbang) do update "
        "set keputusan = excluded.keputusan, isi = excluded.isi, dibuat = now()",
        (
            sesi_id,
            "batal" if kiriman.hasil == "batal" else "kirim",
            Jsonb(kiriman.model_dump()),
        ),
    )


async def selesaikan_kiriman(
    koneksi: AsyncConnection,
    sesi_id: str,
    nomor_samar: str,
    hasil: HasilKirim,
    durasi_ms: int | None = None,
) -> bool:
    """Catat nasib pengiriman. Bila tidak berhasil, pengguna yang memutuskan langkah berikutnya."""
    terkirim = hasil.hasil == "terkirim"
    if not await ubah_status(
        koneksi, sesi_id, "mengirim", "selesai" if terkirim else "menunggu_aksi"
    ):
        return False
    await catat_keputusan(
        koneksi,
        sesi_id,
        Kiriman(hasil=hasil.hasil, nomor=nomor_samar, alasan=hasil.alasan, simulasi=hasil.simulasi),
    )
    isi: dict[str, Any] = {
        "tool": "kirim_whatsapp",
        "masukan": {"nomor": nomor_samar},
        "ringkas": hasil.ringkas(),
        "hasil": hasil.model_dump(),
    }
    if durasi_ms is not None:
        isi["durasi_ms"] = durasi_ms
    await catat_di(koneksi, sesi_id, "tool_selesai" if terkirim else "tool_gagal", isi)
    return True


async def bereskan_macet(koneksi: AsyncConnection, sesi_id: str) -> bool:
    """Server yang mati saat mengirim tidak pernah dilanjutkan, hanya ditandai belum pasti."""
    hasil = await koneksi.execute(
        "select isi from tm.persetujuan where sesi_id = %s and gerbang = 'aksi' "
        "and dibuat < now() - make_interval(secs => %s)",
        (sesi_id, BATAS_MACET_DETIK),
    )
    baris = await hasil.fetchone()
    if baris is None:
        return False
    kiriman = Kiriman(**baris[0])
    return await selesaikan_kiriman(
        koneksi,
        sesi_id,
        kiriman.nomor or "",
        HasilKirim(hasil="belum_pasti", alasan=ALASAN_BELUM_PASTI, simulasi=kiriman.simulasi),
    )
