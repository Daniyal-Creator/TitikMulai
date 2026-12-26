"""Rencana Agen: langkah, bobot, dan radius analisis."""

from typing import Annotated, Literal

from pydantic import BaseModel, Field, field_validator

from app.agen.brief import BriefTerurai
from app.inti.skor import FAKTOR
from app.tools.dasar import NAMA_JENIS

# Nilai Faktor hanya dihitung lebih dulu untuk radius ini.
Radius = Literal[500, 1000, 1500, 2000]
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
        catatan=f"Memakai rencana standar untuk {NAMA_JENIS[brief.jenis_usaha]}. "
        "Kamu bisa mengubah bobot dan radiusnya.",
        mode="bawaan",
    )
