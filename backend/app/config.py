"""Pengaturan dari environment variable. Nilai bawaan hanya untuk lingkungan lokal."""

from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Pengaturan(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    database_url: str = "postgresql://titikmulai:lokal@127.0.0.1:5433/titikmulai"


@lru_cache
def pengaturan() -> Pengaturan:
    return Pengaturan()
