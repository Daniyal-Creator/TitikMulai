"""Uji kemampuan server live (ticket 4): membuat PDF dan mengalirkan kejadian.

Hanya aktif bila UJI_DEPLOY=true. Dihapus setelah laporan dan log asli menggantikannya.
"""

import asyncio
import time
from collections.abc import AsyncIterator

from fastapi import APIRouter, Response
from fastapi.responses import StreamingResponse

router = APIRouter(prefix="/uji", tags=["uji"])

HALAMAN = "<h1>TitikMulai</h1><p>Uji PDF: 62/100 · Cocok, Rp25.000.000</p>" * 40


@router.get("/pdf")
def pdf() -> Response:
    # Diimpor di sini karena pustaka sistemnya tidak tersedia di Windows.
    from weasyprint import HTML

    cpu, mulai = time.process_time(), time.perf_counter()
    isi = HTML(string=HALAMAN).write_pdf()
    return Response(
        isi,
        media_type="application/pdf",
        headers={
            "X-Cpu-Detik": f"{time.process_time() - cpu:.3f}",
            "X-Lama-Detik": f"{time.perf_counter() - mulai:.3f}",
        },
    )


@router.get("/alir")
async def alir(jumlah: int = 5) -> StreamingResponse:
    async def kejadian() -> AsyncIterator[str]:
        for i in range(min(jumlah, 60)):
            yield f"id: {i}\nevent: uji\ndata: {time.time():.3f}\n\n"
            await asyncio.sleep(1)

    return StreamingResponse(
        kejadian(),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache, no-transform", "X-Accel-Buffering": "no"},
    )
