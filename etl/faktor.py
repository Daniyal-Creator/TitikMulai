"""Nilai enam Faktor setiap Blok yang dinilai, untuk kedua Jenis Usaha dan semua radius."""

from typing import Any

import geopandas as gpd
import numpy as np
import pandas as pd
from shapely.geometry.base import BaseGeometry

from app.inti.huff import saingan_per_blok
from app.inti.skor import Angka, nilai_kompetitor, persentil, skor_total


def _koordinat(titik: gpd.GeoSeries) -> Angka:
    return np.column_stack([titik.x, titik.y])


def _jarak(a: Angka, b: Angka) -> Angka:
    return np.hypot(a[:, None, 0] - b[None, :, 0], a[:, None, 1] - b[None, :, 1])


def _terdekat(titik: gpd.GeoSeries, objek: BaseGeometry) -> Angka:
    if objek.is_empty:
        raise ValueError("Tidak ada objek untuk menghitung jarak.")
    return titik.distance(objek).to_numpy()


def hitung_faktor(
    blok: gpd.GeoDataFrame, objek: gpd.GeoDataFrame, par: dict[str, Any]
) -> pd.DataFrame:
    """Kolom: kode, jenis_usaha, radius_m, faktor, nilai_mentah, nilai."""
    dinilai = blok[blok["status_lahan"] != "tidak_layak"]
    pusat = gpd.GeoSeries(dinilai["pusat"], crs=blok.crs)
    xy = _koordinat(pusat)

    def objek_faktor(faktor: str) -> gpd.GeoDataFrame:
        return objek[objek["faktor"] == faktor]

    aktivitas, daya_beli = objek_faktor("aktivitas"), objek_faktor("daya_beli")
    d_aktivitas = _jarak(xy, _koordinat(aktivitas.geometry))
    d_daya_beli = _jarak(xy, _koordinat(daya_beli.geometry))
    # Penduduk di Blok yang tidak layak tetap calon pembeli.
    d_blok = _jarak(xy, _koordinat(gpd.GeoSeries(blok["pusat"], crs=blok.crs)))
    orang = aktivitas["orang"].to_numpy(float)
    penduduk = blok["penduduk"].to_numpy(float)

    akses = objek_faktor("akses")
    ke_jalan = _terdekat(pusat, akses[akses["subtipe"] == "jalan_utama"].union_all())
    ke_transit = _terdekat(pusat, akses[akses["subtipe"] != "jalan_utama"].union_all())
    ke_magnet = _terdekat(pusat, objek_faktor("magnet").union_all())
    # Jarak dibalik, karena lebih dekat berarti lebih baik.
    tetap = {
        "akses": (ke_jalan, (persentil(-ke_jalan) + persentil(-ke_transit)) / 2),
        "magnet": (ke_magnet, persentil(-ke_magnet)),
    }

    bagian = []
    r_kompetitor = par["kompetitor"]["radius_m"]
    bentuk = {k: v for k, v in par["kompetitor"].items() if k != "radius_m"}
    for jenis in par["bobot"]:
        sejenis = objek_faktor("kompetitor")
        sejenis = sejenis[sejenis["jenis_usaha"] == jenis]
        jarak = _jarak(xy, _koordinat(sejenis.geometry))
        kepadatan = np.clip(1 - jarak / r_kompetitor, 0, None).sum(axis=1)
        for r in par["radius_m"]:
            mentah = {
                "aktivitas": (d_aktivitas <= r) @ orang,
                "penduduk": (d_blok <= r) @ penduduk,
                "daya_beli": (d_daya_beli <= r).sum(axis=1).astype(float),
            }
            nilai = {
                **{f: (m, persentil(m)) for f, m in mentah.items()},
                "kompetitor": (kepadatan, nilai_kompetitor(kepadatan, **bentuk)),
                **tetap,
            }
            bagian += [
                pd.DataFrame(
                    {
                        "kode": dinilai["kode"].to_numpy(),
                        "jenis_usaha": jenis,
                        "radius_m": r,
                        "faktor": f,
                        "nilai_mentah": m,
                        "nilai": n,
                    }
                )
                for f, (m, n) in nilai.items()
            ]
    return pd.concat(bagian, ignore_index=True)


def hitung_skor_dasar(faktor: pd.DataFrame, par: dict[str, Any]) -> pd.DataFrame:
    """Skor dan Peringkat Kota dengan bobot standar, untuk Peta Blok."""
    hasil = []
    for jenis, bobot in par["bobot"].items():
        f = faktor[
            (faktor["jenis_usaha"] == jenis) & (faktor["radius_m"] == par["radius_bawaan_m"])
        ]
        tabel = f.pivot(index="kode", columns="faktor", values="nilai")
        skor = skor_total({k: tabel[k].to_numpy() for k in tabel}, bobot)
        hasil.append(
            pd.DataFrame(
                {
                    "kode": tabel.index,
                    "jenis_usaha": jenis,
                    "skor": skor,
                    "peringkat_kota": np.floor(persentil(skor)).astype(int),
                }
            )
        )
    return pd.concat(hasil, ignore_index=True)


def isi_populasi_siang(blok: gpd.GeoDataFrame, objek: gpd.GeoDataFrame) -> pd.Series:
    """Jumlah mahasiswa, siswa, dan pekerja yang tempatnya berada di dalam setiap Blok."""
    aktivitas = objek.loc[objek["faktor"] == "aktivitas", ["orang", "geometry"]]
    di_blok = aktivitas.sjoin(blok[["kode", "geometry"]], predicate="within")
    orang = di_blok["orang"].astype(float).groupby(di_blok["kode"]).sum()
    return blok["kode"].map(orang).fillna(0.0)


def hitung_saingan(
    blok: gpd.GeoDataFrame, objek: gpd.GeoDataFrame, par: dict[str, Any]
) -> pd.DataFrame:
    """Tarikan semua kompetitor di setiap Blok, untuk model Huff."""
    xy = _koordinat(gpd.GeoSeries(blok["pusat"], crs=blok.crs))
    return pd.concat(
        [
            pd.DataFrame(
                {
                    "jenis_usaha": jenis,
                    "lambda": lam,
                    "kode": blok["kode"].to_numpy(),
                    "jumlah": saingan_per_blok(
                        xy,
                        _koordinat(objek[objek["jenis_usaha"] == jenis].geometry),
                        lam,
                        par["omzet"]["jarak_min_m"],
                    ),
                }
            )
            for jenis in par["bobot"]
            for lam in par["omzet"]["lambda"]
        ],
        ignore_index=True,
    )
