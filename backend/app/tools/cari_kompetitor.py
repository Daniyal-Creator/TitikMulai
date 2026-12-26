"""Usaha sejenis di sekitar Blok, hanya dari OSM yang disimpan sendiri."""

from pydantic import BaseModel

from app.tools.dasar import NAMA_JENIS, HasilTool, Konteks, angka, baris

# Di bawah jumlah ini datanya terlalu tipis untuk menilai persaingan.
BATAS_TIPIS = 3

KUERI = """
select coalesce(o.nama, 'Tanpa nama') as nama, round(st_distance(o.geom, p.pusat))::int as jarak_m
from tm.objek o join tm.sel p on p.kode = %(blok)s
where o.jenis_usaha = %(jenis)s and st_dwithin(o.geom, p.pusat, %(radius)s)
order by jarak_m
"""


class Kompetitor(BaseModel):
    nama: str
    jarak_m: int


class DaftarKompetitor(HasilTool):
    jenis_usaha: str
    radius_m: int
    jumlah: int
    data_tipis: bool
    terdekat: list[Kompetitor]

    def ringkas(self) -> str:
        return f"{angka(self.jumlah)} {NAMA_JENIS[self.jenis_usaha]} sejenis"


async def cari_kompetitor(k: Konteks, radius_m: int) -> DaftarKompetitor:
    objek = await baris(
        k.koneksi, KUERI, {"blok": k.blok, "jenis": k.jenis_usaha, "radius": radius_m}
    )
    return DaftarKompetitor(
        jenis_usaha=k.jenis_usaha,
        radius_m=radius_m,
        jumlah=len(objek),
        data_tipis=len(objek) < BATAS_TIPIS,
        terdekat=[Kompetitor(**o) for o in objek[:5]],
    )
