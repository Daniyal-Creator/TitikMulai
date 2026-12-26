"""Jarak Blok ke jalan utama dan ke halte atau stasiun terdekat."""

from app.tools.dasar import HasilTool, Konteks, angka, baris

KUERI = """
select round(min(st_distance(o.geom, p.pusat))
         filter (where o.subtipe = 'jalan_utama'))::int as jarak_jalan_m,
       round(min(st_distance(o.geom, p.pusat))
         filter (where o.subtipe <> 'jalan_utama'))::int as jarak_transit_m
from tm.objek o join tm.sel p on p.kode = %(blok)s
where o.faktor = 'akses'
"""


class Akses(HasilTool):
    jarak_jalan_m: int
    jarak_transit_m: int

    def ringkas(self) -> str:
        return (
            f"{angka(self.jarak_jalan_m)} m ke jalan utama, "
            f"{angka(self.jarak_transit_m)} m ke halte atau stasiun"
        )


async def hitung_akses(k: Konteks) -> Akses:
    return Akses(**(await baris(k.koneksi, KUERI, {"blok": k.blok}))[0])
