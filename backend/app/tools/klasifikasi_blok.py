"""Status Lahan Blok dan Jenis Usaha terbaiknya menurut bobot standar."""

from typing import Literal

from app.tools.dasar import NAMA_JENIS, HasilTool, Konteks, baris

KUERI = """
select s.kode, k.nama as kelurahan, s.status_lahan as status, s.penyebab,
       case when abs(c.skor - m.skor) < (par.isi ->> 'selisih_setara')::real then 'setara'
            when c.skor > m.skor then 'coffee_shop' else 'kedai_makanan' end as jenis_terbaik
from tm.sel s
join tm.kelurahan k on k.id = s.kelurahan_id
join tm.skor_dasar c on c.sel_id = s.id and c.jenis_usaha = 'coffee_shop'
join tm.skor_dasar m on m.sel_id = s.id and m.jenis_usaha = 'kedai_makanan'
cross join (select isi from tm.parameter where aktif) par
where s.kode = %(blok)s
"""

NAMA_STATUS = {"layak": "layak", "bersyarat": "layak bersyarat"}


class KlasifikasiBlok(HasilTool):
    kode: str
    kelurahan: str
    status: Literal["layak", "bersyarat"]
    penyebab: list[str]
    jenis_terbaik: Literal["coffee_shop", "kedai_makanan", "setara"]

    def ringkas(self) -> str:
        terbaik = (
            "coffee shop dan kedai makanan setara"
            if self.jenis_terbaik == "setara"
            else f"paling cocok untuk {NAMA_JENIS[self.jenis_terbaik]}"
        )
        sebab = f" ({', '.join(self.penyebab)})" if self.penyebab else ""
        return f"Blok {self.kode} {NAMA_STATUS[self.status]}{sebab}, {terbaik}"


async def klasifikasi_blok(k: Konteks) -> KlasifikasiBlok:
    return KlasifikasiBlok(**(await baris(k.koneksi, KUERI, {"blok": k.blok}))[0])
