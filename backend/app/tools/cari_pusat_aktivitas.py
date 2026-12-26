"""Kampus, sekolah, dan kantor di sekitar Blok beserta Populasi Siang-nya."""

from pydantic import BaseModel

from app.tools.dasar import HasilTool, Konteks, angka, baris

KUERI = """
select coalesce(o.nama, 'Tanpa nama') as nama, o.subtipe, o.orang::int as orang,
       round(st_distance(o.geom, p.pusat))::int as jarak_m
from tm.objek o join tm.sel p on p.kode = %(blok)s
where o.faktor = 'aktivitas' and st_dwithin(o.geom, p.pusat, %(radius)s)
order by o.orang desc, jarak_m
"""


class Aktivitas(BaseModel):
    nama: str
    subtipe: str
    orang: int
    jarak_m: int


class PusatAktivitas(HasilTool):
    jumlah: int
    populasi_siang: int
    terbesar: list[Aktivitas]

    def ringkas(self) -> str:
        return (
            f"{angka(self.jumlah)} pusat aktivitas, populasi siang sekitar "
            f"{angka(self.populasi_siang)} orang"
        )


async def cari_pusat_aktivitas(k: Konteks, radius_m: int) -> PusatAktivitas:
    objek = await baris(k.koneksi, KUERI, {"blok": k.blok, "radius": radius_m})
    return PusatAktivitas(
        jumlah=len(objek),
        populasi_siang=sum(o["orang"] for o in objek),
        terbesar=[Aktivitas(**o) for o in objek[:5]],
    )
