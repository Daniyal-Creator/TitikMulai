"""Menjalankan berkas SQL di folder migrasi/ satu kali, berurutan menurut nama."""

from pathlib import Path

import psycopg
from langgraph.checkpoint.postgres import PostgresSaver
from psycopg.rows import dict_row

FOLDER = Path(__file__).parent / "migrasi"


def jalankan_migrasi(koneksi: psycopg.Connection) -> list[str]:
    """Terapkan migrasi yang belum pernah berjalan dan kembalikan namanya."""
    baru = []
    with koneksi.transaction():
        koneksi.execute("create extension if not exists postgis")
        koneksi.execute("create extension if not exists pg_trgm")
        koneksi.execute("create schema if not exists tm")
        koneksi.execute(
            "create table if not exists tm.migrasi ("
            "nama text primary key, dijalankan timestamptz not null default now())"
        )
        # Mencegah dua proses menjalankan migrasi yang sama bersamaan.
        koneksi.execute("lock table tm.migrasi in exclusive mode")
        sudah = {nama for (nama,) in koneksi.execute("select nama from tm.migrasi")}
        for berkas in sorted(FOLDER.glob("*.sql")):
            if berkas.name in sudah:
                continue
            koneksi.execute(berkas.read_bytes())
            koneksi.execute("insert into tm.migrasi (nama) values (%s)", (berkas.name,))
            baru.append(berkas.name)
    return baru


def siapkan_checkpoint(url: str) -> None:
    """Buat tabel checkpoint LangGraph di skema tm, bukan public yang terbuka lewat Data API."""
    with psycopg.connect(url, autocommit=True, row_factory=dict_row) as koneksi:
        koneksi.execute("set search_path to tm, public")
        PostgresSaver(koneksi).setup()
