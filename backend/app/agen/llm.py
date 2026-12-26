"""Panggilan ke Gemini, dengan model cadangan dan batas waktu.

Setiap permintaan berdiri sendiri, tanpa riwayat percakapan. Jadi model bisa diganti di tengah
analisis, dan sesi bisa dilanjutkan server lain dari checkpoint.
"""

import asyncio
import logging
import time
from collections.abc import Awaitable, Callable
from dataclasses import dataclass, field
from typing import Any, Literal, Protocol

from pydantic import BaseModel

from app.config import Pengaturan

log = logging.getLogger(__name__)

Mode = Literal["llm", "cadangan"]
BATAS_PER_MODEL_DETIK = 8.0
# Sisa waktu di bawah ini tidak cukup untuk satu jawaban.
SISA_MINIMAL_DETIK = 1.0
GAGAL_BERUNTUN = 3
ISTIRAHAT_DETIK = 60.0


@dataclass(frozen=True)
class AlatLlm:
    nama: str
    guna: str
    argumen: dict[str, Any] | None = None


@dataclass(frozen=True)
class Panggilan:
    nama: str
    argumen: dict[str, Any] = field(default_factory=dict)


class Penyedia(Protocol):
    async def isi_skema[T: BaseModel](
        self, model: str, instruksi: str, isi: str, skema: type[T]
    ) -> T: ...

    async def pilih_alat(
        self, model: str, instruksi: str, isi: str, alat: list[AlatLlm]
    ) -> list[Panggilan]: ...

    async def tutup(self) -> None: ...


class Gemini:
    def __init__(self, kunci: str, **jaringan: Any) -> None:
        # Pustakanya lambat dimuat, jadi hanya dimuat bila AI memang dipakai.
        from google import genai
        from google.genai import types

        self.types = types
        # Batas waktu diatur `Llm`, dan percobaan ulangnya memakai model cadangan.
        self.klien = genai.Client(
            api_key=kunci,
            http_options=types.HttpOptions(
                retry_options=types.HttpRetryOptions(attempts=1),
                async_client_args=jaringan or None,
            ),
        ).aio

    async def _minta(self, model: str, instruksi: str, isi: str, **atur: Any) -> Any:
        return await self.klien.models.generate_content(
            model=model,
            contents=isi,
            config=self.types.GenerateContentConfig(
                system_instruction=instruksi,
                thinking_config=self.types.ThinkingConfig(
                    thinking_level=self.types.ThinkingLevel.LOW
                ),
                **atur,
            ),
        )

    async def isi_skema[T: BaseModel](
        self, model: str, instruksi: str, isi: str, skema: type[T]
    ) -> T:
        jawaban = await self._minta(
            model,
            instruksi,
            isi,
            response_mime_type="application/json",
            response_json_schema=skema.model_json_schema(),
        )
        return skema.model_validate_json(jawaban.text or "")

    async def pilih_alat(
        self, model: str, instruksi: str, isi: str, alat: list[AlatLlm]
    ) -> list[Panggilan]:
        t = self.types
        deklarasi = [
            t.FunctionDeclaration(name=a.nama, description=a.guna, parameters_json_schema=a.argumen)
            for a in alat
        ]
        jawaban = await self._minta(
            model,
            instruksi,
            isi,
            tools=[t.Tool(function_declarations=deklarasi)],
            automatic_function_calling=t.AutomaticFunctionCallingConfig(disable=True),
        )
        return [Panggilan(p.name or "", p.args or {}) for p in jawaban.function_calls or []]

    async def tutup(self) -> None:
        await self.klien.aclose()


class Llm:
    """Coba model utama, lalu cadangan. None berarti kode harus jalan sendiri tanpa AI."""

    def __init__(self, penyedia: Penyedia | None, utama: str, cadangan: str) -> None:
        self.penyedia = penyedia
        self.model: tuple[tuple[Mode, str], ...] = (("llm", utama), ("cadangan", cadangan))
        self.gagal = {utama: 0, cadangan: 0}
        self.istirahat_sampai = {utama: 0.0, cadangan: 0.0}

    @property
    def hidup(self) -> bool:
        return self.penyedia is not None

    async def coba[T](
        self, kerjakan: Callable[[Penyedia, str], Awaitable[T]], batas_detik: float
    ) -> tuple[T, Mode] | None:
        if self.penyedia is None:
            return None
        selesai = time.monotonic() + batas_detik
        for mode, model in self.model:
            sisa = selesai - time.monotonic()
            if sisa < SISA_MINIMAL_DETIK:
                break
            if time.monotonic() < self.istirahat_sampai[model]:
                continue
            try:
                async with asyncio.timeout(min(sisa, BATAS_PER_MODEL_DETIK)):
                    hasil = await kerjakan(self.penyedia, model)
            except Exception as galat:
                # Isi galatnya tidak ditulis, karena bisa memuat brief pengguna.
                kode = getattr(galat, "code", "")
                log.warning("Model %s gagal: %s %s", model, type(galat).__name__, kode)
                self.gagal[model] += 1
                if self.gagal[model] >= GAGAL_BERUNTUN:
                    self.gagal[model] = 0
                    self.istirahat_sampai[model] = time.monotonic() + ISTIRAHAT_DETIK
                continue
            self.gagal[model] = 0
            return hasil, mode
        return None

    async def tutup(self) -> None:
        if self.penyedia is not None:
            await self.penyedia.tutup()


def buat_llm(p: Pengaturan) -> Llm:
    hidup = p.llm_mode == "hidup" and p.gemini_api_key
    return Llm(Gemini(p.gemini_api_key) if hidup else None, p.llm_model_utama, p.llm_model_cadangan)
