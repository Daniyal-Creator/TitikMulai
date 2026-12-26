"""Pengaturan dari environment variable. Nilai bawaan hanya untuk lingkungan lokal."""

from functools import lru_cache
from typing import Literal

from pydantic import AliasChoices, Field, field_validator, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

KUNCI_LOKAL = "kunci-lokal-bukan-untuk-live"


class Pengaturan(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    # Integrasi Supabase di Vercel mengisi POSTGRES_URL_NON_POOLING secara otomatis.
    database_url: str = Field(
        default="postgresql://titikmulai:lokal@127.0.0.1:5433/titikmulai",
        validation_alias=AliasChoices("DATABASE_URL", "POSTGRES_URL_NON_POOLING"),
    )

    # Dipakai untuk menyamarkan identitas dan menandatangani token akun demo.
    secret_key: str = KUNCI_LOKAL
    # Diisi otomatis oleh Vercel.
    vercel: bool = False

    kuota_pengunjung: int = 5
    kuota_ip: int = 30
    kuota_demo: int = 30
    kuota_kirim_pengunjung: int = 3
    kuota_kirim_total: int = 50
    # Tanpa token, pengiriman hanya simulasi.
    fonnte_token: str = ""
    # "daftar_izin" hanya menerima nomor di WA_DAFTAR_IZIN, dipisah koma.
    wa_mode: Literal["terbuka", "daftar_izin"] = "terbuka"
    wa_daftar_izin: str = ""

    # Tanpa kunci atau dengan mode "mati", aplikasi memakai rencana standar tanpa AI.
    gemini_api_key: str = ""
    llm_mode: Literal["hidup", "mati"] = "hidup"
    llm_model_utama: str = "gemini-3.8-flash"
    llm_model_cadangan: str = "gemini-3.5-flash-lite"
    # Analisis dengan AI per hari. Setelah itu analisis tetap jalan dengan rencana standar.
    kuota_ai: int = 300

    # Alamat situs untuk tautan laporan di pesan WhatsApp. Tidak diambil dari permintaan,
    # karena isinya bisa dipalsukan. Vercel mengisi alamat produksinya secara otomatis.
    alamat_publik: str = Field(
        default="http://localhost:3000",
        validation_alias=AliasChoices("ALAMAT_PUBLIK", "VERCEL_PROJECT_PRODUCTION_URL"),
    )

    # Akun bersama untuk juri. Kosong berarti login dimatikan.
    demo_user: str = ""
    demo_password: str = ""

    @field_validator("alamat_publik")
    @classmethod
    def lengkapi_alamat(cls, nilai: str) -> str:
        return (nilai if "://" in nilai else f"https://{nilai}").rstrip("/")

    @model_validator(mode="after")
    def kunci_live_harus_diganti(self) -> "Pengaturan":
        if self.vercel and (self.secret_key == KUNCI_LOKAL or len(self.secret_key) < 32):
            raise ValueError("SECRET_KEY minimal 32 karakter wajib diisi di server live.")
        if self.vercel and not self.alamat_publik.startswith("https://"):
            raise ValueError("ALAMAT_PUBLIK wajib diisi di server live.")
        return self


@lru_cache
def pengaturan() -> Pengaturan:
    return Pengaturan()
