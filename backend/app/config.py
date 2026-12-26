"""Pengaturan dari environment variable. Nilai bawaan hanya untuk lingkungan lokal."""

from functools import lru_cache

from pydantic import AliasChoices, Field, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

KUNCI_LOKAL = "kunci-lokal-bukan-untuk-live"


class Pengaturan(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    # Integrasi Supabase di Vercel mengisi POSTGRES_URL_NON_POOLING secara otomatis.
    database_url: str = Field(
        default="postgresql://titikmulai:lokal@127.0.0.1:5433/titikmulai",
        validation_alias=AliasChoices("DATABASE_URL", "POSTGRES_URL_NON_POOLING"),
    )
    uji_deploy: bool = False

    # Dipakai untuk menyamarkan identitas dan menandatangani token akun demo.
    secret_key: str = KUNCI_LOKAL
    # Diisi otomatis oleh Vercel.
    vercel: bool = False

    kuota_pengunjung: int = 5
    kuota_ip: int = 30
    kuota_demo: int = 30

    # Akun bersama untuk juri. Kosong berarti login dimatikan.
    demo_user: str = ""
    demo_password: str = ""

    @model_validator(mode="after")
    def kunci_live_harus_diganti(self) -> "Pengaturan":
        if self.vercel and (self.secret_key == KUNCI_LOKAL or len(self.secret_key) < 32):
            raise ValueError("SECRET_KEY minimal 32 karakter wajib diisi di server live.")
        return self


@lru_cache
def pengaturan() -> Pengaturan:
    return Pengaturan()
