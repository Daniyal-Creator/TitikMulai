"""Pergantian model, batas waktu, dan bentuk permintaan ke Gemini. Tanpa jaringan."""

import asyncio
import json
from collections.abc import Awaitable, Callable
from typing import Any

import httpx2
import pytest
from pydantic import BaseModel

from app.agen import llm as modul
from app.agen.llm import AlatLlm, Gemini, Llm, Panggilan, buat_llm
from app.config import Pengaturan


class Salam(BaseModel):
    isi: str


def jalan[T](tugas: Awaitable[T]) -> T:
    async def _utama() -> T:
        return await tugas

    return asyncio.run(_utama())


def buat(kerja: dict[str, Any]) -> tuple[Llm, list[str], Callable[..., Any]]:
    """`kerja` memetakan model ke jawabannya, atau ke galat yang dilempar."""
    dipanggil: list[str] = []

    async def kerjakan(_: Any, model: str) -> Any:
        dipanggil.append(model)
        hasil = kerja[model]
        if isinstance(hasil, Exception):
            raise hasil
        if hasil == "lambat":
            await asyncio.sleep(5)
        return hasil

    return Llm(object(), "utama", "kedua"), dipanggil, kerjakan  # type: ignore[arg-type]


def test_model_cadangan_dipakai_bila_yang_utama_gagal() -> None:
    llm, dipanggil, kerjakan = buat({"utama": RuntimeError(), "kedua": "halo"})
    assert jalan(llm.coba(kerjakan, 5)) == ("halo", "cadangan")
    assert dipanggil == ["utama", "kedua"]


def test_kosong_bila_semua_gagal_atau_ai_mati() -> None:
    llm, _, kerjakan = buat({"utama": RuntimeError(), "kedua": RuntimeError()})
    assert jalan(llm.coba(kerjakan, 5)) is None
    assert jalan(Llm(None, "utama", "kedua").coba(kerjakan, 5)) is None


def test_model_yang_lambat_ditinggalkan(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(modul, "BATAS_PER_MODEL_DETIK", 0.05)
    llm, _, kerjakan = buat({"utama": "lambat", "kedua": "halo"})
    assert jalan(llm.coba(kerjakan, 5)) == ("halo", "cadangan")


def test_waktu_total_dibatasi(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(modul, "SISA_MINIMAL_DETIK", 0.05)
    llm, dipanggil, kerjakan = buat({"utama": "lambat", "kedua": "halo"})
    assert jalan(llm.coba(kerjakan, 0.1)) is None
    assert dipanggil == ["utama"]


def test_model_yang_terus_gagal_diistirahatkan(monkeypatch: pytest.MonkeyPatch) -> None:
    kerja = {"utama": RuntimeError(), "kedua": "halo"}
    llm, dipanggil, kerjakan = buat(kerja)
    for _ in range(5):
        jalan(llm.coba(kerjakan, 5))
    assert dipanggil.count("utama") == 3
    # Dicoba lagi setelah masa istirahatnya lewat.
    kerja["utama"] = "pulih"  # type: ignore[assignment]
    llm.istirahat_sampai["utama"] = 0
    assert jalan(llm.coba(kerjakan, 5)) == ("pulih", "llm")


def test_ai_hanya_hidup_bila_ada_kunci() -> None:
    dasar = {"_env_file": None}
    assert not buat_llm(Pengaturan(**dasar, gemini_api_key="")).hidup
    assert not buat_llm(Pengaturan(**dasar, gemini_api_key="x", llm_mode="mati")).hidup


def gemini_dengan(jawaban: dict[str, Any], kode: int = 200) -> tuple[Gemini, list[Any]]:
    """Pustaka Gemini asli dengan jaringan tiruan."""
    permintaan: list[Any] = []

    def balas(r: httpx2.Request) -> httpx2.Response:
        permintaan.append((str(r.url), json.loads(r.content)))
        return httpx2.Response(kode, json=jawaban)

    g = Gemini("kunci-uji", transport=httpx2.MockTransport(balas))
    return g, permintaan


def kandidat(*bagian: dict[str, Any]) -> dict[str, Any]:
    return {"candidates": [{"content": {"role": "model", "parts": list(bagian)}}]}


def test_permintaan_berskema() -> None:
    g, permintaan = gemini_dengan(kandidat({"text": '{"isi": "halo"}'}))
    assert jalan(g.isi_skema("gemini-3.8-flash", "Sapa.", "Budi", Salam)) == Salam(isi="halo")
    ((url, isi),) = permintaan
    assert "gemini-3.8-flash:generateContent" in url
    assert "kunci-uji" not in url
    atur = isi["generationConfig"]
    assert atur["responseMimeType"] == "application/json"
    assert "isi" in json.dumps(atur)
    # Tingkat "minimal" ditolak gemini-3.8-flash.
    assert atur["thinkingConfig"] == {"thinking_level": "LOW"}


def test_permintaan_dengan_tool() -> None:
    g, permintaan = gemini_dengan(
        kandidat(
            {"functionCall": {"name": "a", "args": {"radius_m": 500}}, "thoughtSignature": "eA=="},
            {"functionCall": {"name": "b"}},
        )
    )
    alat = [AlatLlm("a", "Alat A", {"type": "object", "properties": {}}), AlatLlm("b", "Alat B")]
    hasil = jalan(g.pilih_alat("gemini-3.8-flash", "Pilih.", "{}", alat))
    assert hasil == [Panggilan("a", {"radius_m": 500}), Panggilan("b", {})]
    # Alatnya tidak dijalankan pustaka, jadi hanya ada satu permintaan.
    assert len(permintaan) == 1
    deklarasi = permintaan[0][1]["tools"][0]["functionDeclarations"]
    assert [d["name"] for d in deklarasi] == ["a", "b"]


def test_galat_gemini_tidak_dicoba_ulang_oleh_pustaka() -> None:
    g, permintaan = gemini_dengan({"error": {"code": 429, "message": "habis"}}, 429)
    llm = Llm(g, "satu", "dua")
    assert jalan(llm.coba(lambda p, m: p.isi_skema(m, "x", "y", Salam), 5)) is None
    assert len(permintaan) == 2


def test_jawaban_kosong_dianggap_gagal() -> None:
    g, _ = gemini_dengan({"candidates": [{"finishReason": "SAFETY"}]})
    llm = Llm(g, "satu", "dua")
    assert jalan(llm.coba(lambda p, m: p.isi_skema(m, "x", "y", Salam), 5)) is None
