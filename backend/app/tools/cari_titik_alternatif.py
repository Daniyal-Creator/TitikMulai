"""Sampai tiga Titik di sekitar yang skornya lebih tinggi, dengan bobot rencana yang sama."""

from typing import Literal

from psycopg.types.json import Jsonb
from pydantic import BaseModel

from app.inti.alternatif import pilih_berjauhan
from app.inti.skor import FAKTOR, label_skor
from app.tools.cek_wilayah_layanan import cek_titik
from app.tools.dasar import HasilTool, Konteks, angka, baris, bulat
from app.tools.hitung_skor import RINCIAN

JUMLAH = 3
JARAK_ANTAR_M = 400

# Hanya Blok yang dinilai yang ada di faktor_sel, jadi Blok tidak layak tidak pernah ikut.
KUERI_KANDIDAT = """
select s.kode, st_x(s.pusat) as x, st_y(s.pusat) as y,
       sum(f.nilai::float8 * (%(bobot)s::jsonb ->> f.faktor)::float8) / 100 as skor
from tm.sel p
join tm.sel s on st_dwithin(s.pusat, p.pusat, %(radius)s)
join tm.faktor_sel f on f.sel_id = s.id
where p.kode = %(blok)s and f.jenis_usaha = %(jenis)s and f.radius_m = %(radius_analisis)s
group by s.id
"""

KUERI_RINCI = """
select s.kode, s.status_lahan as status, s.penyebab, k.nama as kelurahan,
       st_y(st_transform(s.pusat, 4326)) as lat, st_x(st_transform(s.pusat, 4326)) as lon,
       round(st_distance(s.pusat, p.pusat))::int as jarak_m,
       (select t.nama from tm.tempat t
        where t.jenis = 'jalan' and st_dwithin(t.geom::geography,
                                               st_transform(s.pusat, 4326)::geography, 250)
        order by t.geom <-> st_transform(s.pusat, 4326) limit 1) as jalan,
       (select jsonb_object_agg(f.faktor, f.nilai) from tm.faktor_sel f
        where f.sel_id = s.id and f.jenis_usaha = %(jenis)s
          and f.radius_m = %(radius_analisis)s) as nilai
from tm.sel s
join tm.sel p on p.kode = %(blok)s
join tm.kelurahan k on k.id = s.kelurahan_id
where s.kode = any(%(terpilih)s)
"""


class Alternatif(BaseModel):
    blok: str
    nama: str
    lat: float
    lon: float
    jarak_m: int
    skor: int
    label: str
    status: Literal["layak", "bersyarat"]
    penyebab: list[str]
    alasan: str


class TitikAlternatif(HasilTool):
    alternatif: list[Alternatif]
    sudah_terbaik: bool
    radius_m: int

    def ringkas(self) -> str:
        if self.sudah_terbaik:
            return f"Titik ini sudah yang terbaik dalam {angka(self.radius_m)} m"
        return (
            f"{len(self.alternatif)} titik dengan skor lebih tinggi dalam "
            f"{angka(self.radius_m)} m, tertinggi {self.alternatif[0].skor}/100"
        )


def _alasan(
    nilai: dict[str, float],
    awal: dict[str, float],
    bobot: dict[str, float],
    status: str,
    penyebab: list[str],
) -> str:
    """Dua Faktor yang paling menaikkan skor dibanding Titik awal."""
    selisih = {f: (nilai[f] - awal[f]) * bobot[f] for f in FAKTOR}
    unggul = [f for f in sorted(FAKTOR, key=lambda f: -selisih[f]) if selisih[f] > 0][:2]
    bagian = [
        f"{RINCIAN[f][0].split(' (')[0].lower()} ({bulat(nilai[f])} dibanding {bulat(awal[f])})"
        for f in unggul
    ]
    teks = f"Unggul di {' dan '.join(bagian)}."
    if status == "bersyarat":
        teks += f" Layak bersyarat karena {', '.join(penyebab)}, jadi cek izin dan kondisinya."
    return teks


async def cari_titik_alternatif(k: Konteks, radius_m: int) -> TitikAlternatif:
    isi = {
        "blok": k.blok,
        "jenis": k.jenis_usaha,
        "radius": radius_m,
        "radius_analisis": k.radius_analisis_m,
        "bobot": Jsonb(k.bobot),
    }
    semua = {b["kode"]: b for b in await baris(k.koneksi, KUERI_KANDIDAT, isi)}
    # Dibandingkan setelah dibulatkan, supaya yang tampil memang terlihat lebih tinggi.
    skor_awal = bulat(semua[k.blok]["skor"])
    terpilih = pilih_berjauhan(
        (
            (b["kode"], b["skor"], b["x"], b["y"])
            for b in semua.values()
            if bulat(b["skor"]) > skor_awal
        ),
        JUMLAH,
        JARAK_ANTAR_M,
    )
    if not terpilih:
        return TitikAlternatif(alternatif=[], sudah_terbaik=True, radius_m=radius_m)

    kode = [t[0] for t in terpilih]
    rinci = {
        b["kode"]: b
        for b in await baris(k.koneksi, KUERI_RINCI, {**isi, "terpilih": [*kode, k.blok]})
    }
    alternatif = []
    for t in kode:
        r = rinci[t]
        lat, lon = r["lat"], r["lon"]
        # Pusat Blok bisa jatuh di sungai atau makam, jadi geser ke bagian yang bisa dipakai.
        cek = await cek_titik(k.koneksi, lat, lon)
        if not cek.boleh and cek.titik_terdekat and cek.titik_terdekat.blok == t:
            lat, lon = cek.titik_terdekat.lat, cek.titik_terdekat.lon
        skor = bulat(semua[t]["skor"])
        alternatif.append(
            Alternatif(
                blok=t,
                nama=f"{r['jalan'] or f'Blok {t}'}, {r['kelurahan']}",
                lat=lat,
                lon=lon,
                jarak_m=r["jarak_m"],
                skor=skor,
                label=label_skor(skor),
                status=r["status"],
                penyebab=r["penyebab"],
                alasan=_alasan(
                    r["nilai"], rinci[k.blok]["nilai"], k.bobot, r["status"], r["penyebab"]
                ),
            )
        )
    return TitikAlternatif(alternatif=alternatif, sudah_terbaik=False, radius_m=radius_m)
