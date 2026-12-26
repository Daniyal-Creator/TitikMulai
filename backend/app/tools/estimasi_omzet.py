"""Estimasi Omzet bulanan untuk toko pengguna di Titik-nya."""

from collections import defaultdict
from typing import Any

import numpy as np
from psycopg import AsyncConnection

from app.inti.huff import Asumsi, Omzet, daya_tarik_bawaan, hitung_omzet
from app.tools.dasar import HasilTool, angka, baris

KUERI = """
select st_x(s.pusat) as x, st_y(s.pusat) as y, s.penduduk, s.populasi_siang,
       a.lambda, a.jumlah
from tm.sel s join tm.saingan_sel a on a.sel_id = s.id
where a.jenis_usaha = %(jenis)s
order by a.lambda, s.id
"""

KUERI_TITIK = """
select st_x(t) as x, st_y(t) as y
from (select st_transform(titik, 32748) as t from tm.sesi where id = %(sesi)s) p
"""


class HasilOmzet(HasilTool, Omzet):
    def ringkas(self) -> str:
        return (
            f"Rp{angka(self.pesimis)} sampai Rp{angka(self.optimis)} per bulan, "
            f"moderat Rp{angka(self.moderat)}"
        )


async def parameter_omzet(koneksi: AsyncConnection) -> dict[str, Any]:
    """Memakai parameter aktif, karena saingan_sel juga dihitung dari parameter itu."""
    hasil = await baris(koneksi, "select isi -> 'omzet' as isi from tm.parameter where aktif", {})
    par: dict[str, Any] = hasil[0]["isi"]
    return par


def asumsi_bawaan(par: dict[str, Any], jenis_usaha: str, modal: int | None) -> tuple[Asumsi, str]:
    """Asumsi awal beserta alasan skala tokonya."""
    skala = daya_tarik_bawaan(modal, par["ambang_modal"][jenis_usaha])
    belanja = par["belanja_makanan_jadi"] * par["porsi_belanja"][jenis_usaha]
    asumsi = Asumsi(
        daya_tarik=skala,
        porsi_siang=par["porsi_siang"],
        belanja_per_orang=round(belanja / 1000) * 1000,
        harga_per_transaksi=par["harga_per_transaksi"][jenis_usaha],
    )
    if modal is None:
        return asumsi, "Modal belum disebut di brief, jadi skala awalnya sedang."
    return asumsi, f"Modal {_rupiah(modal)}, jadi skala awalnya {skala}."


def _rupiah(nilai: int) -> str:
    """150000000 menjadi "Rp150 juta"."""
    for satuan, nama in ((1_000_000_000, "miliar"), (1_000_000, "juta")):
        if nilai >= satuan:
            return f"Rp{f'{nilai / satuan:.2f}'.rstrip('0').rstrip('.').replace('.', ',')} {nama}"
    return f"Rp{angka(nilai)}"


async def estimasi_omzet(
    koneksi: AsyncConnection, sesi_id: str, jenis_usaha: str, asumsi: Asumsi
) -> HasilOmzet:
    par = await parameter_omzet(koneksi)
    (titik,) = await baris(koneksi, KUERI_TITIK, {"sesi": sesi_id})
    per_lambda = defaultdict(list)
    for b in await baris(koneksi, KUERI, {"jenis": jenis_usaha}):
        per_lambda[b["lambda"]].append(b)
    blok = next(iter(per_lambda.values()))
    hasil = hitung_omzet(
        (titik["x"], titik["y"]),
        np.array([(b["x"], b["y"]) for b in blok]),
        np.array([b["penduduk"] for b in blok]),
        np.array([b["populasi_siang"] for b in blok]),
        {lam: np.array([b["jumlah"] for b in isi]) for lam, isi in per_lambda.items()},
        asumsi,
        par,
        par["pesaing_tak_tercatat"]["jumlah"][jenis_usaha],
    )
    return HasilOmzet(**hasil.model_dump())
