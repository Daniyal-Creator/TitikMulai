"""Peta SVG untuk laporan, digambar dari data sendiri tanpa tile luar."""

from html import escape
from typing import Any

from psycopg import AsyncConnection

from app.tools.dasar import baris

LEBAR_MIN_M = 1800
PINGGIR_M = 350
RASIO = 1.6

WARNA_STATUS = {"layak": "#E3F1E4", "bersyarat": "#F6E3A6", "tidak_layak": "#DDA79C"}

KUERI_BINGKAI = """
select st_x(p) as x, st_y(p) as y from (
  select st_transform(st_setsrid(st_makepoint(lon, lat), 4326), 32748) as p
  from unnest(%(lat)s::float8[], %(lon)s::float8[]) with ordinality as t (lat, lon, n) order by n
) titik
"""

BINGKAI = "st_makeenvelope(%(x0)s, %(y0)s, %(x1)s, %(y1)s, 32748)"

KUERI_BLOK = f"""
select s.status_lahan as status, st_assvg(st_transform(s.geom, 32748), 1, 0) as jalur
from tm.sel s where s.geom && st_transform({BINGKAI}, 4326) order by s.id
"""

KUERI_SUNGAI = f"""
select st_assvg(st_clipbybox2d(l.geom, {BINGKAI}), 1, 0) as jalur
from tm.lahan_non_usaha l where l.jenis like 'sungai%%' and l.geom && {BINGKAI}
"""

KUERI_JALAN = f"""
select st_assvg(st_clipbybox2d(o.geom, {BINGKAI}), 1, 0) as jalur
from tm.objek o where o.subtipe = 'jalan_utama' and o.geom && {BINGKAI}
"""

KUERI_KOMPETITOR = f"""
select st_x(o.geom)::int as x, st_y(o.geom)::int as y
from tm.objek o where o.jenis_usaha = %(jenis)s and o.geom && {BINGKAI}
"""


async def gambar_peta(
    koneksi: AsyncConnection,
    titik: tuple[float, float],
    alternatif: list[tuple[float, float]],
    jenis_usaha: str,
) -> str:
    """`titik` dan `alternatif` berupa (lintang, bujur)."""
    semua = [titik, *alternatif]
    xy = [
        (b["x"], b["y"])
        for b in await baris(
            koneksi, KUERI_BINGKAI, {"lat": [t[0] for t in semua], "lon": [t[1] for t in semua]}
        )
    ]
    kiri, kanan = min(x for x, _ in xy) - PINGGIR_M, max(x for x, _ in xy) + PINGGIR_M
    bawah, atas = min(y for _, y in xy) - PINGGIR_M, max(y for _, y in xy) + PINGGIR_M
    lebar = max(kanan - kiri, (atas - bawah) * RASIO, LEBAR_MIN_M)
    tinggi = lebar / RASIO
    x0, y1 = (kiri + kanan - lebar) / 2, (bawah + atas + tinggi) / 2
    isi: dict[str, Any] = {
        "x0": x0,
        "x1": x0 + lebar,
        "y0": y1 - tinggi,
        "y1": y1,
        "jenis": jenis_usaha,
    }
    # Ukuran penanda mengikuti lebar peta, supaya sama besar di kertas.
    u = lebar / 100

    bagian = [
        f'<path class="blok" d="{b["jalur"]}" fill="{WARNA_STATUS[b["status"]]}" '
        f'stroke="#FFFFFF" stroke-width="{u * 0.12:.1f}"/>'
        for b in await baris(koneksi, KUERI_BLOK, isi)
    ]
    bagian += [
        f'<path d="{b["jalur"]}" fill="#8FB8D8"/>'
        for b in await baris(koneksi, KUERI_SUNGAI, isi)
        if b["jalur"]
    ]
    bagian += [
        f'<path d="{b["jalur"]}" fill="none" stroke="#8C8C88" stroke-width="{u * 0.45:.1f}"/>'
        for b in await baris(koneksi, KUERI_JALAN, isi)
        if b["jalur"]
    ]
    bagian += [
        f'<circle cx="{b["x"]}" cy="{-b["y"]}" r="{u * 0.55:.1f}" fill="#1A1A1A"/>'
        for b in await baris(koneksi, KUERI_KOMPETITOR, isi)
    ]
    for nomor, (x, y) in enumerate(xy[1:], 1):
        bagian.append(
            f'<circle cx="{x:.0f}" cy="{-y:.0f}" r="{u * 1.9:.1f}" fill="#2F6690" '
            f'stroke="#FFFFFF" stroke-width="{u * 0.35:.1f}"/>'
            f'<text x="{x:.0f}" y="{-y + u * 0.85:.0f}" font-size="{u * 2.4:.0f}" '
            f'font-weight="bold" fill="#FFFFFF" text-anchor="middle">{nomor}</text>'
        )
    x, y = xy[0]
    bagian.append(
        f'<circle cx="{x:.0f}" cy="{-y:.0f}" r="{u * 1.9:.1f}" fill="#FFFFFF" '
        f'stroke="#D9660B" stroke-width="{u:.1f}"/>'
    )
    # Skala 500 m di sudut kiri bawah.
    sx, sy = x0 + u * 3, -(y1 - tinggi) - u * 3
    bagian.append(
        f'<path d="M {sx:.0f} {sy:.0f} h 500" stroke="#1A1A1A" stroke-width="{u * 0.5:.1f}"/>'
        f'<text x="{sx:.0f}" y="{sy - u:.0f}" font-size="{u * 2:.0f}" fill="#1A1A1A">500 m</text>'
    )
    judul = escape("Peta Titik, Titik Alternatif, dan Status Lahan")
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" role="img" aria-label="{judul}" '
        f'viewBox="{x0:.0f} {-y1:.0f} {lebar:.0f} {tinggi:.0f}">'
        f'<rect x="{x0:.0f}" y="{-y1:.0f}" width="{lebar:.0f}" height="{tinggi:.0f}" '
        f'fill="#F4F3EF"/>{"".join(bagian)}</svg>'
    )
