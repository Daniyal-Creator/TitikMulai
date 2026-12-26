"""Memastikan sebuah Titik bisa dinilai, atau mencari penggantinya yang terdekat."""

from typing import Any, Literal

from psycopg import AsyncConnection
from psycopg.rows import dict_row
from pydantic import BaseModel

# Titik pengganti diletakkan sejauh ini dari tepi sungai, makam, dan batas kota.
JARAK_AMAN_M = 5


class TitikPengganti(BaseModel):
    lat: float
    lon: float
    nama: str
    blok: str
    jarak_m: int


class HasilCek(BaseModel):
    boleh: bool
    kode: Literal["DI_LUAR_WILAYAH", "LAHAN_TIDAK_LAYAK"] | None = None
    pesan: str | None = None
    penyebab: str | None = None
    blok: str | None = None
    nama: str | None = None
    titik_terdekat: TitikPengganti | None = None


KUERI_CEK = """
with p as (select st_setsrid(st_makepoint(%(lon)s, %(lat)s), 4326) as g)
select s.kode, k.nama as kelurahan, s.status_lahan, s.penyebab,
       (select l.jenis from tm.lahan_non_usaha l, p
        where st_covers(l.geom, st_transform(p.g, 32748)) limit 1) as di_atas
from p
left join tm.sel s on st_covers(s.geom, p.g)
left join tm.kelurahan k on k.id = s.kelurahan_id
order by s.id limit 1
"""

# Dari Blok terdekat yang dinilai, buang bagian yang tidak bisa dipakai, lalu ambil titik
# terdekat di sisanya.
KUERI_PENGGANTI = """
with p as (
  select st_transform(st_setsrid(st_makepoint(%(lon)s, %(lat)s), 4326), 32748) as g
), dekat as (
  select s.kode, s.kelurahan_id, st_transform(s.geom, 32748) as geom
  from tm.sel s, p
  where s.status_lahan <> 'tidak_layak'
  order by s.pusat <-> p.g limit 25
), bisa as (
  select d.kode, d.kelurahan_id, st_buffer(st_difference(d.geom, coalesce(
    (select st_union(st_intersection(l.geom, st_expand(d.geom, 1)))
     from tm.lahan_non_usaha l where st_intersects(l.geom, d.geom)),
    'SRID=32748;GEOMETRYCOLLECTION EMPTY'::geometry)), -%(aman)s) as geom
  from dekat d
), terdekat as (
  select b.kode, b.kelurahan_id, st_closestpoint(b.geom, p.g) as titik,
         st_distance(b.geom, p.g) as jarak
  from bisa b, p where not st_isempty(b.geom)
  order by jarak limit 1
)
select st_y(st_transform(titik, 4326)) as lat, st_x(st_transform(titik, 4326)) as lon,
       terdekat.kode as blok, k.nama as kelurahan, round(jarak)::int as jarak_m
from terdekat join tm.kelurahan k on k.id = kelurahan_id
"""


async def _satu(koneksi: AsyncConnection, kueri: str, isi: dict[str, Any]) -> dict[str, Any] | None:
    async with koneksi.cursor(row_factory=dict_row) as kursor:
        await kursor.execute(kueri.encode(), isi)
        return await kursor.fetchone()


async def _pengganti(koneksi: AsyncConnection, lat: float, lon: float) -> TitikPengganti | None:
    baris = await _satu(koneksi, KUERI_PENGGANTI, {"lat": lat, "lon": lon, "aman": JARAK_AMAN_M})
    if baris is None:
        return None
    nama = f"Blok {baris['blok']}, {baris.pop('kelurahan')}"
    return TitikPengganti(nama=nama, **baris)


async def cek_titik(koneksi: AsyncConnection, lat: float, lon: float) -> HasilCek:
    """Periksa berurutan: batas kota, tutupan lahan tepat di Titik, lalu status Blok-nya."""
    baris = await _satu(koneksi, KUERI_CEK, {"lat": lat, "lon": lon})
    if baris is None or baris["kode"] is None:
        return HasilCek(
            boleh=False,
            kode="DI_LUAR_WILAYAH",
            pesan="Titik ini berada di luar Kota Bogor. TitikMulai baru menilai Kota Bogor.",
            titik_terdekat=await _pengganti(koneksi, lat, lon),
        )
    blok, nama = baris["kode"], f"Blok {baris['kode']}, {baris['kelurahan']}"
    if baris["di_atas"]:
        penyebab = baris["di_atas"]
        pesan = f"Titik ini berada di atas {penyebab}, jadi tidak bisa dipakai untuk usaha."
    elif baris["status_lahan"] == "tidak_layak":
        penyebab = baris["penyebab"][0]
        pesan = f"Sebagian besar Blok ini berupa {penyebab}, jadi tidak dinilai."
    else:
        return HasilCek(boleh=True, blok=blok, nama=nama)
    return HasilCek(
        boleh=False,
        kode="LAHAN_TIDAK_LAYAK",
        pesan=pesan,
        penyebab=penyebab,
        blok=blok,
        nama=nama,
        titik_terdekat=await _pengganti(koneksi, lat, lon),
    )
