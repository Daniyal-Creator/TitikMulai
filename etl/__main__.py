"""Jalankan seluruh ETL. Aman diulang, karena semua perubahan berada di satu transaksi."""

import psycopg

from app.config import pengaturan
from app.db.migrasi import jalankan_migrasi
from etl.batas_grid import baca_kelurahan, buat_blok
from etl.periksa import periksa
from etl.simpan import simpan_blok
from etl.unduh import ambil


def main() -> None:
    kelurahan = baca_kelurahan(ambil("batas"))
    blok = buat_blok(kelurahan)
    with psycopg.connect(pengaturan().database_url) as koneksi:
        jalankan_migrasi(koneksi)
        koneksi.commit()
        simpan_blok(koneksi, kelurahan, blok)
        if gagal := periksa(koneksi):
            koneksi.rollback()
            raise SystemExit("ETL dibatalkan, database tidak diubah:\n- " + "\n- ".join(gagal))
    print(
        f"Selesai: {len(kelurahan)} kelurahan, {len(blok)} Blok, "
        f"{blok['penduduk'].sum():,.0f} Penduduk."
    )


if __name__ == "__main__":
    main()
