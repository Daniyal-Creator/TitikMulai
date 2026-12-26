"""Bentuk penolakan yang sama untuk semua endpoint: `{"kode": ..., "pesan": ..., ...}`."""

from typing import Any

from fastapi import Request
from fastapi.encoders import jsonable_encoder
from fastapi.responses import JSONResponse


class Tolak(Exception):
    def __init__(self, status: int, kode: str, pesan: str, **isi: Any) -> None:
        super().__init__(kode)
        self.status = status
        self.isi = {"kode": kode, "pesan": pesan, **isi}


async def balas_tolak(_: Request, galat: Exception) -> JSONResponse:
    assert isinstance(galat, Tolak)  # noqa: S101 - hanya didaftarkan untuk Tolak
    return JSONResponse(jsonable_encoder(galat.isi), status_code=galat.status)
