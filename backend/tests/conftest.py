import asyncio
import os
import sys
from collections.abc import Iterator

import psycopg
import pytest
from fastapi.testclient import TestClient
from kota_uji import KOSONGKAN, isi_kota
from psycopg import conninfo, sql

from app.config import pengaturan
from app.db.migrasi import jalankan_migrasi, siapkan_checkpoint

# BAGIAN_UJI membedakan database, supaya tes bisa dibagi dan dijalankan bersamaan.
DB_UJI = f"titikmulai_uji{os.environ.get('BAGIAN_UJI', '')}"

if sys.platform == "win32":
    # psycopg async tidak mendukung event loop bawaan Windows.
    asyncio.set_event_loop_policy(asyncio.WindowsSelectorEventLoopPolicy())


@pytest.fixture(scope="session")
def url_uji() -> str:
    """Database kosong khusus tes, dibuat ulang setiap sesi. Data asli tidak disentuh."""
    url = pengaturan().database_url
    with psycopg.connect(url, autocommit=True) as k:
        nama = sql.Identifier(DB_UJI)
        k.execute(sql.SQL("drop database if exists {} with (force)").format(nama))
        k.execute(sql.SQL("create database {}").format(nama))
    url = conninfo.make_conninfo(url, dbname=DB_UJI)
    with psycopg.connect(url) as k:
        jalankan_migrasi(k)
    siapkan_checkpoint(url)
    return url


@pytest.fixture
def koneksi(url_uji: str) -> Iterator[psycopg.Connection]:
    with psycopg.connect(url_uji) as k:
        yield k
        k.rollback()


@pytest.fixture
def klien_api(url_uji: str, monkeypatch: pytest.MonkeyPatch) -> Iterator[TestClient]:
    """Aplikasi sungguhan yang terhubung ke database tes."""
    monkeypatch.setenv("DATABASE_URL", url_uji)
    # Tes tidak pernah memanggil AI atau WhatsApp sungguhan, walaupun kuncinya ada di .env.
    monkeypatch.setenv("LLM_MODE", "mati")
    monkeypatch.setenv("FONNTE_TOKEN", "")
    pengaturan.cache_clear()
    from app.main import app

    with TestClient(app) as klien:
        yield klien
    pengaturan.cache_clear()


@pytest.fixture
def klien_kota(url_uji: str, klien_api: TestClient) -> Iterator[TestClient]:
    """Aplikasi dengan database berisi kota kecil buatan."""
    with psycopg.connect(url_uji) as k:
        isi_kota(k)
    yield klien_api
    with psycopg.connect(url_uji) as k:
        k.execute(KOSONGKAN.encode())
