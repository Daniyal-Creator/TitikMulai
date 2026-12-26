"""Rencana Agen: langkah, bobot, dan radius analisis."""

import re
from typing import Annotated, Literal

from pydantic import BaseModel, Field, field_validator

from app.agen.brief import BriefTerurai
from app.agen.llm import Mode
from app.agen.pembaca import Usulan
from app.inti.bobot import GESER_MAKS, sesuaikan_bobot
from app.inti.skor import FAKTOR
from app.tools.dasar import NAMA_JENIS, angka

# Nilai Faktor hanya dihitung lebih dulu untuk radius ini.
Radius = Literal[500, 1000, 1500, 2000]
PILIHAN_RADIUS: tuple[Radius, ...] = (500, 1000, 1500, 2000)
Bobot = dict[str, Annotated[float, Field(ge=0, le=100)]]

LANGKAH = [
    "query_penduduk",
    "cari_pusat_aktivitas",
    "cari_kompetitor",
    "hitung_akses",
    "klasifikasi_blok",
    "hitung_skor",
    "cari_titik_alternatif",
]


class PilihanPengguna(BaseModel):
    """Bagian rencana yang boleh diubah pengguna di Persetujuan Rencana."""

    bobot: Bobot
    radius_analisis_m: Radius
    radius_cari_m: Radius

    @field_validator("bobot")
    @classmethod
    def total_harus_100(cls, bobot: Bobot) -> Bobot:
        if set(bobot) != set(FAKTOR):
            raise ValueError("Bobot harus memuat keenam Faktor.")
        if abs(sum(bobot.values()) - 100) > 0.05:
            raise ValueError("Total bobot harus 100.")
        return bobot


class Penyesuaian(BaseModel):
    kunci: str
    dari: float
    ke: float
    alasan: str


class Rencana(PilihanPengguna):
    langkah: list[str]
    penyesuaian: list[Penyesuaian] = []
    catatan: str
    mode: Literal["llm", "cadangan", "bawaan"]


def rencana_bawaan(brief: BriefTerurai, bobot: dict[str, float], radius: Radius) -> Rencana:
    """Rencana standar tanpa AI."""
    return Rencana(
        langkah=LANGKAH,
        bobot=bobot,
        radius_analisis_m=radius,
        radius_cari_m=2000,
        catatan="AI sedang tidak tersedia, jadi memakai rencana standar untuk "
        f"{NAMA_JENIS[brief.jenis_usaha]}. Kamu bisa mengubah bobot dan radiusnya.",
        mode="bawaan",
    )


def _rapikan_alasan(teks: str) -> str:
    """Alasan dari AI tidak boleh memuat angka, karena semua angka harus berasal dari kode."""
    teks = " ".join(teks.split())
    if not teks or len(teks) > 200 or re.search(r"\d|https?:|www\.", teks):
        return "Disesuaikan dengan isi brief."
    return teks if teks.endswith((".", "!", "?")) else f"{teks}."


def rencana_dari_usulan(
    brief: BriefTerurai,
    dasar: dict[str, float],
    usulan: Usulan,
    mode: Mode,
    modal_menurut_aturan: int | None,
) -> Rencana:
    """Rencana dari usulan AI, setelah bobot dan radiusnya dibatasi kode."""
    diminta = {u.kunci: u for u in usulan.bobot if abs(u.bobot - dasar[u.kunci]) >= 0.5}
    bobot = sesuaikan_bobot(dasar, {k: u.bobot for k, u in diminta.items()})
    penyesuaian = []
    for kunci, u in diminta.items():
        alasan = _rapikan_alasan(u.alasan)
        if abs(u.bobot - bobot[kunci]) >= 0.5:
            alasan += (
                f" AI mengusulkan {angka(u.bobot)}%, lalu dipangkas karena setiap bobot hanya "
                f"boleh bergeser {GESER_MAKS} poin dan totalnya harus 100%."
            )
        penyesuaian.append(
            Penyesuaian(kunci=kunci, dari=dasar[kunci], ke=bobot[kunci], alasan=alasan)
        )
    catatan = (
        "Bobot disesuaikan dengan brief-mu. Faktor lain ikut bergeser sedikit supaya totalnya "
        "tetap 100%."
        if penyesuaian
        else f"Brief-mu cocok dengan bobot standar untuk {NAMA_JENIS[brief.jenis_usaha]}."
    )
    # Angka modal menentukan omzet, jadi pengguna diberi tahu bila dua cara membacanya berbeda.
    if brief.modal_rupiah != modal_menurut_aturan:
        catatan += (
            f" Modalmu dibaca Rp{angka(brief.modal_rupiah)}. Bila keliru, kirim brief lagi "
            "dengan angka yang jelas."
            if brief.modal_rupiah
            else " Modalmu tidak terbaca. Bila sudah ada, kirim brief lagi dengan angka yang jelas."
        )
    return Rencana(
        langkah=LANGKAH,
        bobot=bobot,
        radius_analisis_m=min(PILIHAN_RADIUS, key=lambda r: abs(r - usulan.radius_analisis_m)),
        radius_cari_m=2000,
        penyesuaian=penyesuaian,
        catatan=f"{catatan} Kamu bisa mengubah bobot dan radiusnya.",
        mode=mode,
    )
