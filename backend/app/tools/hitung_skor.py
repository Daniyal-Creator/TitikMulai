"""Skor Kecocokan Lokasi, Peringkat Kota, dan rincian enam Faktor."""

from psycopg.types.json import Jsonb
from pydantic import BaseModel

from app.inti.skor import FAKTOR, label_skor
from app.tools.dasar import HasilTool, Konteks, angka, baris, bulat

KUERI_SKOR = """
with total as (
  select sel_id, sum(nilai::float8 * (%(bobot)s::jsonb ->> faktor)::float8) / 100 as skor
  from tm.faktor_sel
  where jenis_usaha = %(jenis)s and radius_m = %(radius)s
  group by sel_id
), urut as (
  select sel_id, skor, floor(100 * percent_rank() over (order by skor))::int as peringkat_kota
  from total
)
select skor, peringkat_kota from urut where sel_id = %(sel)s
"""

KUERI_FAKTOR = """
select f.faktor, f.nilai_mentah, f.nilai, f.sel_id
from tm.faktor_sel f join tm.sel s on s.id = f.sel_id
where s.kode = %(blok)s and f.jenis_usaha = %(jenis)s and f.radius_m = %(radius)s
"""

OSM = "OpenStreetMap"
# label, sumber, estimasi, dan penjelasan nilai mentahnya
RINCIAN = {
    "aktivitas": (
        "Pusat aktivitas (Populasi Siang)",
        "OpenStreetMap, BPS, dan data kampus",
        True,
        "Sekitar {n} mahasiswa, siswa, dan pekerja dalam {r} m",
    ),
    "kompetitor": (
        "Kompetitor sejenis",
        OSM,
        False,
        "Kluster sedang dinilai paling baik, terlalu padat atau kosong dinilai lebih rendah",
    ),
    "penduduk": (
        "Penduduk di sekitar",
        "Dukcapil Kota Bogor, Semester I 2025",
        True,
        "Sekitar {n} penduduk dalam {r} m",
    ),
    "daya_beli": (
        "Indikator daya beli",
        OSM,
        True,
        "{n} bank, ATM, dan minimarket dalam {r} m",
    ),
    "akses": (
        "Akses jalan dan transportasi",
        OSM,
        False,
        "{n} m ke jalan utama",
    ),
    "magnet": (
        "Magnet pengunjung luar kota",
        OSM,
        True,
        "{n} m ke wisata, hotel, mal, atau pasar terdekat",
    ),
}


class NilaiFaktor(BaseModel):
    kunci: str
    label: str
    nilai_mentah: float
    keterangan: str
    nilai: int
    bobot: float
    kontribusi: float
    sumber: str
    estimasi: bool


class Skor(HasilTool):
    skor: int
    label: str
    peringkat_kota: int
    faktor: list[NilaiFaktor]

    def ringkas(self) -> str:
        return (
            f"Skor {self.skor}/100 ({self.label}), lebih cocok dari "
            f"{self.peringkat_kota}% titik lain di Kota Bogor"
        )


async def hitung_skor(k: Konteks) -> Skor:
    isi = {
        "blok": k.blok,
        "jenis": k.jenis_usaha,
        "radius": k.radius_analisis_m,
        "bobot": Jsonb(k.bobot),
    }
    nilai = {b["faktor"]: b for b in await baris(k.koneksi, KUERI_FAKTOR, isi)}
    total = (await baris(k.koneksi, KUERI_SKOR, {**isi, "sel": nilai["akses"]["sel_id"]}))[0]
    faktor = []
    for kunci in FAKTOR:
        label, sumber, estimasi, keterangan = RINCIAN[kunci]
        n = nilai[kunci]
        faktor.append(
            NilaiFaktor(
                kunci=kunci,
                label=label,
                nilai_mentah=round(n["nilai_mentah"], 2),
                keterangan=keterangan.format(
                    n=angka(n["nilai_mentah"]), r=angka(k.radius_analisis_m)
                ),
                nilai=bulat(n["nilai"]),
                bobot=k.bobot[kunci],
                kontribusi=round(n["nilai"] * k.bobot[kunci] / 100, 1),
                sumber=sumber,
                estimasi=estimasi,
            )
        )
    skor = bulat(total["skor"])
    return Skor(
        skor=skor,
        label=label_skor(skor),
        peringkat_kota=total["peringkat_kota"],
        faktor=faktor,
    )
