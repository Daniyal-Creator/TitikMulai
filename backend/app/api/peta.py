"""Data peta: Peta Blok serta lapisan kompetitor dan pusat aktivitas."""

from typing import Literal

from fastapi import APIRouter, Response
from psycopg import AsyncConnection

from app.db.pool import Koneksi

router = APIRouter(tags=["peta"])

# Data hanya berubah saat ETL dijalankan, jadi boleh disimpan di browser dan CDN.
SIMPAN = "public, max-age=300, s-maxage=3600, stale-while-revalidate=86400"

# Skor memakai bobot standar, bukan bobot Rencana Agen.
KUERI_BLOK = b"""
with aktif as (
  select (isi ->> 'selisih_setara')::real as setara from tm.parameter where aktif
), blok as (
  select s.kode, s.geom, k.nama as kelurahan, s.status_lahan, s.penyebab,
         c.skor as skor_c, c.peringkat_kota as peringkat_c,
         m.skor as skor_m, m.peringkat_kota as peringkat_m
  from tm.sel s
  join tm.kelurahan k on k.id = s.kelurahan_id
  left join tm.skor_dasar c on c.sel_id = s.id and c.jenis_usaha = 'coffee_shop'
  left join tm.skor_dasar m on m.sel_id = s.id and m.jenis_usaha = 'kedai_makanan'
)
select json_build_object('type', 'FeatureCollection', 'features', coalesce(json_agg(
  json_build_object(
    'type', 'Feature',
    'geometry', st_asgeojson(geom, 6)::json,
    'properties', json_build_object(
      'kode', kode,
      'kelurahan', kelurahan,
      'status', status_lahan,
      'penyebab', penyebab,
      'skor_coffee_shop', round(skor_c),
      'peringkat_coffee_shop', peringkat_c,
      'skor_kedai_makanan', round(skor_m),
      'peringkat_kedai_makanan', peringkat_m,
      'jenis_terbaik', case
        when skor_c is null then null
        when abs(skor_c - skor_m) < setara then 'setara'
        when skor_c > skor_m then 'coffee_shop'
        else 'kedai_makanan'
      end
    )
  ) order by kode), '[]'::json))::text
from blok cross join aktif
"""

KUERI_LAPISAN = b"""
select json_build_object('type', 'FeatureCollection', 'features', coalesce(json_agg(
  json_build_object(
    'type', 'Feature',
    'geometry', st_asgeojson(st_transform(geom, 4326), 6)::json,
    'properties', json_build_object(
      'nama', nama,
      'subtipe', subtipe,
      'jenis_usaha', jenis_usaha,
      'orang', orang,
      'estimasi', estimasi
    )
  ) order by id), '[]'::json))::text
from tm.objek where faktor = %s
"""


async def _geojson(
    koneksi: AsyncConnection, kueri: bytes, parameter: tuple[str, ...] = ()
) -> Response:
    baris = await (await koneksi.execute(kueri, parameter)).fetchone()
    assert baris is not None  # noqa: S101 - agregat selalu mengembalikan satu baris
    return Response(baris[0], media_type="application/geo+json", headers={"Cache-Control": SIMPAN})


@router.get("/blok")
async def blok(koneksi: Koneksi) -> Response:
    """Seluruh Blok beserta Status Lahan dan Jenis Usaha terbaiknya."""
    return await _geojson(koneksi, KUERI_BLOK)


@router.get("/lapisan/{faktor}")
async def lapisan(faktor: Literal["kompetitor", "aktivitas"], koneksi: Koneksi) -> Response:
    """Titik kompetitor atau pusat aktivitas."""
    return await _geojson(koneksi, KUERI_LAPISAN, (faktor,))
