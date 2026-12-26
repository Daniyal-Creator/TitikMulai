"""Jalankan seluruh ETL. Aman diulang, karena semua perubahan berada di satu transaksi."""

import json

import geopandas as gpd
import psycopg

from app.config import pengaturan
from app.db.migrasi import jalankan_migrasi, siapkan_checkpoint
from etl.batas_grid import METER, WGS84, baca_kelurahan, buat_blok
from etl.faktor import (
    hitung_faktor,
    hitung_saingan,
    hitung_skor_dasar,
    isi_populasi_siang,
)
from etl.lahan import beri_status, buat_lahan
from etl.objek import MANUAL, buat_objek, geometri
from etl.periksa import periksa
from etl.simpan import (
    simpan_blok,
    simpan_faktor,
    simpan_objek,
    simpan_parameter,
    simpan_tempat,
)
from etl.tempat import buat_tempat
from etl.unduh import ambil


def main() -> None:
    par = json.loads((MANUAL / "parameter.json").read_text(encoding="utf-8"))
    kelurahan = baca_kelurahan(ambil("batas"))
    kota = kelurahan.union_all()
    poi, data_lahan = ambil("poi"), ambil("lahan")
    objek = buat_objek(poi, ambil("jalan_utama"), kota, pinggir_m=max(par["radius_m"]))
    lahan = buat_lahan(data_lahan, poi, par["lahan"]["buffer_m"])
    bersejarah = gpd.GeoSeries(
        [geometri(e) for e in data_lahan if "historic" in e["tags"]], crs=WGS84
    ).to_crs(METER)
    blok = beri_status(
        buat_blok(kelurahan),
        lahan,
        bersejarah,
        objek[objek["subtipe"] == "jalan_utama"].geometry,
        par["lahan"],
    )
    tempat = buat_tempat(
        {"tempat": ambil("tempat"), "poi": poi, "jalan": ambil("jalan")}, kelurahan
    )
    blok["populasi_siang"] = isi_populasi_siang(blok, objek)
    faktor = hitung_faktor(blok, objek, par)
    saingan = hitung_saingan(blok, objek, par)
    skor = hitung_skor_dasar(faktor, par)

    with psycopg.connect(pengaturan().database_url) as koneksi:
        jalankan_migrasi(koneksi)
        koneksi.commit()
        siapkan_checkpoint(pengaturan().database_url)
        simpan_parameter(koneksi, par)
        simpan_blok(koneksi, kelurahan, blok)
        simpan_objek(koneksi, objek, lahan)
        simpan_faktor(koneksi, faktor, skor, saingan)
        simpan_tempat(koneksi, tempat)
        if gagal := periksa(koneksi):
            koneksi.rollback()
            raise SystemExit("ETL dibatalkan, database tidak diubah:\n- " + "\n- ".join(gagal))
    print(
        f"Selesai: {len(kelurahan)} kelurahan, {len(blok)} Blok, "
        f"{blok['penduduk'].sum():,.0f} Penduduk, {len(objek)} objek, {len(tempat)} tempat."
    )
    print("Status Lahan:", blok["status_lahan"].value_counts().to_dict())


if __name__ == "__main__":
    main()
