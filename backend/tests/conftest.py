from collections.abc import Iterator

import psycopg
import pytest
from psycopg import conninfo, sql

from app.config import pengaturan
from app.db.migrasi import jalankan_migrasi

DB_UJI = "titikmulai_uji"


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
    return url


@pytest.fixture
def koneksi(url_uji: str) -> Iterator[psycopg.Connection]:
    with psycopg.connect(url_uji) as k:
        yield k
        k.rollback()
