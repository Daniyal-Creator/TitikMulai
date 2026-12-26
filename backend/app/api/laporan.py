"""Laporan Lokasi yang bisa dibuka siapa pun yang punya tautannya."""

from fastapi import APIRouter, Response

from app.api.galat import Tolak
from app.db.pool import Koneksi
from app.tools.buat_laporan_pdf import buka_laporan

router = APIRouter(prefix="/laporan", tags=["laporan"])


@router.get("/{token}.pdf")
async def laporan(token: str, koneksi: Koneksi, unduh: bool = False) -> Response:
    isi = await buka_laporan(koneksi, token)
    if isi is None:
        raise Tolak(404, "LAPORAN_TIDAK_ADA", "Laporan ini tidak ditemukan.")
    cara = "attachment" if unduh else "inline"
    return Response(
        isi,
        media_type="application/pdf",
        headers={
            "Content-Disposition": f'{cara}; filename="Laporan-Lokasi-TitikMulai.pdf"',
            # Isinya terkunci, jadi CDN boleh menyimpannya dan menghemat CPU.
            "Cache-Control": "public, max-age=300, s-maxage=86400",
            "X-Robots-Tag": "noindex, nofollow",
        },
    )
