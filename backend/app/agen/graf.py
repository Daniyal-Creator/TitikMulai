"""Graf agen LangGraph. Setiap tool adalah satu langkah yang tersimpan di checkpoint.

Aturan `interrupt()`: node gerbang diulang dari awal saat dilanjutkan, jadi isinya hanya
`interrupt()`. Nomor penerima laporan tidak boleh masuk ke `Keadaan`.
"""

from typing import Any, TypedDict

from langgraph.checkpoint.base import BaseCheckpointSaver
from langgraph.graph import END, START, StateGraph
from langgraph.graph.state import CompiledStateGraph
from langgraph.types import interrupt
from psycopg_pool import AsyncConnectionPool

from app.agen.brief import BriefTerurai
from app.agen.kejadian import ubah_status
from app.agen.penjelasan import KOMPETITOR_LUAS, catatan_keterbatasan, jelaskan
from app.agen.rencana import rencana_bawaan
from app.tools.daftar import jalankan_tool
from app.tools.dasar import RADIUS_KOMPETITOR_LUAS_M, RADIUS_KOMPETITOR_M, Konteks


class Keadaan(TypedDict, total=False):
    sesi_id: str
    blok: str
    brief: dict[str, Any]
    rencana: dict[str, Any]
    hasil_tool: dict[str, dict[str, Any]]


def buat_graf(pool: AsyncConnectionPool, penyimpan: BaseCheckpointSaver) -> CompiledStateGraph:
    async def susun_rencana(state: Keadaan) -> Keadaan:
        async with pool.connection() as koneksi:
            hasil = await koneksi.execute(
                "select p.isi from tm.sesi s join tm.parameter p on p.versi = s.versi_parameter "
                "where s.id = %s",
                (state["sesi_id"],),
            )
            baris = await hasil.fetchone()
            assert baris is not None  # noqa: S101 - dijamin foreign key
            brief = BriefTerurai.model_validate(state["brief"])
            rencana = rencana_bawaan(
                brief, baris[0]["bobot"][brief.jenis_usaha], baris[0]["radius_bawaan_m"]
            ).model_dump()
            await ubah_status(
                koneksi, state["sesi_id"], "menyusun_rencana", "menunggu_rencana", rencana=rencana
            )
        return {"rencana": rencana}

    async def gerbang_rencana(state: Keadaan) -> Keadaan:
        return {"rencana": interrupt({"gerbang": "rencana"}), "hasil_tool": {}}

    def langkah_berikutnya(state: Keadaan) -> str | None:
        hasil = state["hasil_tool"]
        # Bila kompetitor terlalu sedikit, cari lebih jauh untuk memberi konteks.
        if hasil.get("cari_kompetitor", {}).get("data_tipis") and KOMPETITOR_LUAS not in hasil:
            return KOMPETITOR_LUAS
        return next((t for t in state["rencana"]["langkah"] if t not in hasil), None)

    async def jalankan_langkah(state: Keadaan) -> Keadaan:
        langkah = langkah_berikutnya(state)
        assert langkah is not None  # noqa: S101 - dijaga oleh sisi graf
        rencana = state["rencana"]
        radius = {
            "query_penduduk": rencana["radius_analisis_m"],
            "cari_pusat_aktivitas": rencana["radius_analisis_m"],
            "cari_kompetitor": RADIUS_KOMPETITOR_M,
            KOMPETITOR_LUAS: RADIUS_KOMPETITOR_LUAS_M,
            "cari_titik_alternatif": rencana["radius_cari_m"],
        }
        nama = "cari_kompetitor" if langkah == KOMPETITOR_LUAS else langkah
        masukan = {"radius_m": radius[langkah]} if langkah in radius else {}
        hasil = await jalankan_tool(
            pool,
            state["sesi_id"],
            nama,
            masukan,
            lambda koneksi: Konteks(
                koneksi=koneksi,
                blok=state["blok"],
                jenis_usaha=state["brief"]["jenis_usaha"],
                bobot=rencana["bobot"],
                radius_analisis_m=rencana["radius_analisis_m"],
            ),
        )
        return {"hasil_tool": {**state["hasil_tool"], langkah: hasil}}

    async def rangkum(state: Keadaan) -> Keadaan:
        t = state["hasil_tool"]
        hasil = {
            **t["hitung_skor"],
            "jumlah_kompetitor": t["cari_kompetitor"]["jumlah"],
            "blok": t["klasifikasi_blok"],
            "alternatif": t["cari_titik_alternatif"]["alternatif"],
            "sudah_terbaik": t["cari_titik_alternatif"]["sudah_terbaik"],
            "catatan": catatan_keterbatasan(t, state["rencana"]["radius_analisis_m"]),
        }
        hasil["penjelasan"] = jelaskan(hasil, state["brief"]["jenis_usaha"])
        async with pool.connection() as koneksi:
            await ubah_status(
                koneksi, state["sesi_id"], "menganalisis", "menunggu_asumsi", hasil=hasil
            )
        return {}

    def masih_ada(state: Keadaan) -> str:
        return "jalankan_langkah" if langkah_berikutnya(state) else "rangkum"

    graf = StateGraph(Keadaan)
    graf.add_node("susun_rencana", susun_rencana)
    graf.add_node("gerbang_rencana", gerbang_rencana)
    graf.add_node("jalankan_langkah", jalankan_langkah)
    graf.add_node("rangkum", rangkum)
    graf.add_edge(START, "susun_rencana")
    graf.add_edge("susun_rencana", "gerbang_rencana")
    graf.add_conditional_edges("gerbang_rencana", masih_ada, ["jalankan_langkah", "rangkum"])
    graf.add_conditional_edges("jalankan_langkah", masih_ada, ["jalankan_langkah", "rangkum"])
    graf.add_edge("rangkum", END)
    return graf.compile(checkpointer=penyimpan)
