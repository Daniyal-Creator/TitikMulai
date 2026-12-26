"""Pengaturan dari environment variable. Nilai bawaan hanya untuk lingkungan lokal."""

from functools import lru_cache

from pydantic import AliasChoices, Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Pengaturan(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    # Integrasi Supabase di Vercel mengisi POSTGRES_URL_NON_POOLING secara otomatis.
    database_url: str = Field(
        default="postgresql://titikmulai:lokal@127.0.0.1:5433/titikmulai",
        validation_alias=AliasChoices("DATABASE_URL", "POSTGRES_URL_NON_POOLING"),
    )
    uji_deploy: bool = False


@lru_cache
def pengaturan() -> Pengaturan:
    return Pengaturan()
