"""Graf agen LangGraph. Setiap tool adalah satu langkah yang tersimpan di checkpoint.

Aturan `interrupt()`: node gerbang diulang dari awal saat dilanjutkan, jadi isinya hanya
`interrupt()`. Nomor penerima laporan tidak boleh masuk ke `Keadaan`.
"""

import time
from typing import Any, TypedDict

from langgraph.checkpoint.base import BaseCheckpointSaver
from langgraph.graph import END, START, StateGraph
from langgraph.graph.state import CompiledStateGraph
from langgraph.types import interrupt
from psycopg_pool import AsyncConnectionPool

from app.agen.brief import BriefTerurai, urai_dengan_aturan
from app.agen.kejadian import ubah_status
from app.agen.llm import Llm
from app.agen.pembaca import Usulan
from app.agen.pemilih import (
    BATAS_LOOP_DETIK,
    PUTARAN_MAKS,
    Langkah,
    pilih_langkah,
    tertunda,
)
from app.agen.penjelasan import (
    KOMPETITOR_LUAS,
    catatan_keterbatasan,
    jelaskan,
    jelaskan_dengan_ai,
)
from app.agen.rencana import rencana_bawaan, rencana_dari_usulan
from app.tools.buat_laporan_pdf import buat_laporan_pdf
from app.tools.daftar import TOOL, jalankan_tool
from app.tools.dasar import RADIUS_KOMPETITOR_LUAS_M, RADIUS_KOMPETITOR_M, Konteks
from app.tools.estimasi_omzet import asumsi_bawaan, estimasi_omzet, parameter_omzet


class Keadaan(TypedDict, total=False):
    sesi_id: str
    blok: str
    brief: dict[str, Any]
    rencana: dict[str, Any]
    hasil_tool: dict[str, dict[str, Any]]
    omzet: dict[str, Any]
    # Langkah pilihan Gemini yang belum dijalankan, dan batas pemakaian AI-nya.
    antrean: list[Langkah]
    putaran: int
    mulai_analisis: float
    ai_selesai: bool


def buat_graf(
    pool: AsyncConnectionPool, penyimpan: BaseCheckpointSaver, llm: Llm
) -> CompiledStateGraph:
    async def susun_rencana(state: Keadaan) -> Keadaan:
        async with pool.connection() as koneksi:
            hasil = await koneksi.execute(
                "select p.isi, s.usulan, s.mode_ai, s.brief_teks from tm.sesi s "
                "join tm.parameter p on p.versi = s.versi_parameter "
                "where s.id = %s",
                (state["sesi_id"],),
            )
            baris = await hasil.fetchone()
            assert baris is not None  # noqa: S101 - dijamin foreign key
            brief = BriefTerurai.model_validate(state["brief"])
            isi, usulan, mode_ai, brief_teks = baris
            bobot = isi["bobot"][brief.jenis_usaha]
            rencana = (
                rencana_dari_usulan(
                    brief,
                    bobot,
                    Usulan.model_validate(usulan),
                    mode_ai,
                    urai_dengan_aturan(brief_teks).modal_rupiah,
                )
                if mode_ai
                else rencana_bawaan(brief, bobot, isi["radius_bawaan_m"])
            ).model_dump()
            await ubah_status(
                koneksi, state["sesi_id"], "menyusun_rencana", "menunggu_rencana", rencana=rencana
            )
        return {"rencana": rencana}

    async def gerbang_rencana(state: Keadaan) -> Keadaan:
        rencana = interrupt({"gerbang": "rencana"})
        # Bila AI sudah gagal saat membaca brief, sisa sesinya juga berjalan tanpa AI.
        return {
            "rencana": rencana,
            "hasil_tool": {},
            "antrean": [],
            "putaran": 0,
            "ai_selesai": rencana["mode"] == "bawaan",
        }

    async def minta_langkah(state: Keadaan) -> Keadaan:
        """Gemini memilih langkah berikutnya. Tanpa pilihan yang sah, kode mengambil alih."""
        mulai = state.get("mulai_analisis", time.time())
        sisa = BATAS_LOOP_DETIK - (time.time() - mulai)
        antrean: list[Langkah] = []
        if sisa > 0 and state["putaran"] < PUTARAN_MAKS:
            antrean = await pilih_langkah(
                llm, state["brief"], state["rencana"]["langkah"], state["hasil_tool"], sisa
            )
        return {
            "antrean": antrean,
            "putaran": state["putaran"] + 1,
            "mulai_analisis": mulai,
            "ai_selesai": not antrean,
        }

    async def jalankan_langkah(state: Keadaan) -> Keadaan:
        # Sesi dari versi sebelumnya belum punya antrean.
        pilihan, *sisa = state.get("antrean") or [
            Langkah(
                langkah=tertunda(state["rencana"]["langkah"], state["hasil_tool"])[0],
                radius_m=None,
            )
        ]
        langkah = pilihan["langkah"]
        rencana = state["rencana"]
        radius = {
            "query_penduduk": rencana["radius_analisis_m"],
            "cari_pusat_aktivitas": rencana["radius_analisis_m"],
            "cari_kompetitor": RADIUS_KOMPETITOR_M,
            KOMPETITOR_LUAS: pilihan["radius_m"] or RADIUS_KOMPETITOR_LUAS_M,
            "cari_titik_alternatif": rencana["radius_cari_m"],
        }
        nama = "cari_kompetitor" if langkah == KOMPETITOR_LUAS else langkah
        masukan = {"radius_m": radius[langkah]} if langkah in radius else {}
        hasil = await jalankan_tool(
            pool,
            state["sesi_id"],
            nama,
            masukan,
            lambda koneksi: TOOL[nama](
                Konteks(
                    koneksi=koneksi,
                    blok=state["blok"],
                    jenis_usaha=state["brief"]["jenis_usaha"],
                    bobot=rencana["bobot"],
                    radius_analisis_m=rencana["radius_analisis_m"],
                ),
                **masukan,
            ),
        )
        return {"hasil_tool": {**state["hasil_tool"], langkah: hasil}, "antrean": sisa}

    async def hitung_omzet(state: Keadaan) -> Keadaan:
        """Omzet dengan asumsi bawaan. Pengguna memeriksanya di Persetujuan Asumsi."""
        brief = BriefTerurai.model_validate(state["brief"])
        async with pool.connection() as koneksi:
            asumsi, alasan = asumsi_bawaan(
                await parameter_omzet(koneksi), brief.jenis_usaha, brief.modal_rupiah
            )
        omzet = await jalankan_tool(
            pool,
            state["sesi_id"],
            "estimasi_omzet",
            asumsi.model_dump(),
            lambda koneksi: estimasi_omzet(koneksi, state["sesi_id"], brief.jenis_usaha, asumsi),
        )
        return {
            "omzet": {
                "asumsi": asumsi.model_dump(),
                "alasan_daya_tarik": alasan,
                "omzet": omzet,
            }
        }

    async def gerbang_asumsi(state: Keadaan) -> Keadaan:
        interrupt({"gerbang": "asumsi"})
        return {}

    async def rangkum(state: Keadaan) -> Keadaan:
        t = state["hasil_tool"]
        hasil = {
            **t["hitung_skor"],
            "jumlah_kompetitor": t["cari_kompetitor"]["jumlah"],
            "blok": t["klasifikasi_blok"],
            "alternatif": t["cari_titik_alternatif"]["alternatif"],
            "sudah_terbaik": t["cari_titik_alternatif"]["sudah_terbaik"],
            **state["omzet"],
            "catatan": catatan_keterbatasan(t, state["rencana"]["radius_analisis_m"]),
        }
        jenis = state["brief"]["jenis_usaha"]
        dengan_ai = state["rencana"]["mode"] != "bawaan"
        hasil["penjelasan"] = (
            await jelaskan_dengan_ai(llm, hasil, jenis) if dengan_ai else None
        ) or jelaskan(hasil, jenis)
        async with pool.connection() as koneksi:
            await ubah_status(
                koneksi, state["sesi_id"], "menganalisis", "menunggu_asumsi", hasil=hasil
            )
        return {}

    async def buat_laporan(state: Keadaan) -> Keadaan:
        await jalankan_tool(
            pool,
            state["sesi_id"],
            "buat_laporan_pdf",
            {},
            lambda koneksi: buat_laporan_pdf(koneksi, state["sesi_id"]),
        )
        async with pool.connection() as koneksi:
            await ubah_status(koneksi, state["sesi_id"], "membuat_laporan", "menunggu_aksi")
        return {}

    def berikutnya(state: Keadaan) -> str:
        if state.get("antrean"):
            return "jalankan_langkah"
        if not tertunda(state["rencana"]["langkah"], state["hasil_tool"]):
            return "hitung_omzet"
        return "jalankan_langkah" if state.get("ai_selesai", True) else "minta_langkah"

    graf = StateGraph(Keadaan)
    graf.add_node("susun_rencana", susun_rencana)
    graf.add_node("gerbang_rencana", gerbang_rencana)
    graf.add_node("minta_langkah", minta_langkah)
    graf.add_node("jalankan_langkah", jalankan_langkah)
    graf.add_node("hitung_omzet", hitung_omzet)
    graf.add_node("rangkum", rangkum)
    graf.add_node("gerbang_asumsi", gerbang_asumsi)
    graf.add_node("buat_laporan", buat_laporan)
    graf.add_edge(START, "susun_rencana")
    graf.add_edge("susun_rencana", "gerbang_rencana")
    for asal in ("gerbang_rencana", "minta_langkah", "jalankan_langkah"):
        graf.add_conditional_edges(
            asal, berikutnya, ["minta_langkah", "jalankan_langkah", "hitung_omzet"]
        )
    graf.add_edge("hitung_omzet", "rangkum")
    graf.add_edge("rangkum", "gerbang_asumsi")
    graf.add_edge("gerbang_asumsi", "buat_laporan")
    graf.add_edge("buat_laporan", END)
    return graf.compile(checkpointer=penyimpan)
