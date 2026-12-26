"""Penduduk yang tinggal di sekitar Blok."""

from app.tools.dasar import HasilTool, Konteks, angka, baris

KUERI = """
select coalesce(round(sum(s.penduduk::float8)), 0)::int as jumlah,
       coalesce(sum(s.luas_m2::float8), 0) / (pi() * %(radius)s ^ 2) < 0.85 as dekat_batas_kota
from tm.sel s join tm.sel p on p.kode = %(blok)s
where st_dwithin(s.pusat, p.pusat, %(radius)s)
"""


class Penduduk(HasilTool):
    jumlah: int
    # Sebagian lingkarannya di luar kota, dan penduduk di sana tidak tersedia.
    dekat_batas_kota: bool

    def ringkas(self) -> str:
        return f"{angka(self.jumlah)} penduduk"


async def query_penduduk(k: Konteks, radius_m: int) -> Penduduk:
    hasil = await baris(k.koneksi, KUERI, {"blok": k.blok, "radius": radius_m})
    return Penduduk(**hasil[0])
