"""Menjalankan berkas SQL di folder migrasi/ satu kali, berurutan menurut nama."""

from pathlib import Path

import psycopg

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
