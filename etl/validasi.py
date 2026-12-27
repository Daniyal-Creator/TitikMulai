"""Uji validasi skor coffee shop (PRD 9.3).

    npm run validasi -- kandidat     buat daftar acak untuk diverifikasi tim
    npm run validasi -- kalibrasi    lihat hasil pada 70% sampel, boleh diulang
    npm run validasi -- uji          buka 30% sisanya, sekali saja

Skor lebih tinggi di tempat usaha yang mapan hanya berarti cocok, bukan sebab-akibat.
"""

import csv
import re
import sys
from collections.abc import Callable
from dataclasses import dataclass
from datetime import date
from pathlib import Path
from typing import Any

import numpy as np
import psycopg

from app.config import pengaturan
from app.inti.bobot import GESER_MAKS, sesuaikan_bobot
from app.inti.skor import FAKTOR, Angka, nilai_kompetitor, persentil, skor_total

AKAR = Path(__file__).parents[1]
SAMPEL = AKAR / "etl/manual/sampel_mapan.csv"
LAPORAN = AKAR / "docs/HASIL-VALIDASI.md"
KOLOM = ["osm_id", "nama", "kelurahan", "buka_2_tahun", "ramai", "sumber"]

JENIS = "coffee_shop"
SEED = 2027
MINIMAL = 30
KONTROL_PER_SAMPEL = 5
PORSI_KALIBRASI = 0.7
ULANGAN = 2000
JUMLAH_KANDIDAT = 100

Skor = Callable[[Angka], Angka]


@dataclass(frozen=True)
class Kota:
    """Semua Blok yang dinilai, dengan data yang sama seperti yang dipakai aplikasi."""

    kecamatan: np.ndarray
    xy: Angka
    nilai: dict[str, Angka]
    toko_id: list[str]
    toko_xy: Angka
    # Indeks Blok tempat setiap toko berada, atau -1 bila Bloknya tidak dinilai.
    toko_blok: np.ndarray
    parameter: dict[str, Any]

    def tarikan(self) -> Angka:
        """Sumbangan setiap toko (kolom) pada kepadatan kompetitor setiap Blok (baris)."""
        jarak = np.hypot(
            self.xy[:, None, 0] - self.toko_xy[None, :, 0],
            self.xy[:, None, 1] - self.toko_xy[None, :, 1],
        )
        return np.clip(1 - jarak / self.parameter["kompetitor"]["radius_m"], 0, None)


@dataclass(frozen=True)
class Pasangan:
    """Satu coffee shop mapan (indeks toko) dan Blok pembandingnya."""

    toko: int
    kontrol: tuple[int, ...]


def pilih_kontrol(kota: Kota, sampel: list[int], acak: np.random.Generator) -> list[Pasangan]:
    """Lima Blok tanpa coffee shop di kecamatan yang sama. Setiap Blok hanya dipakai sekali."""
    kosong = np.setdiff1d(np.arange(len(kota.xy)), kota.toko_blok)
    hasil, terpakai = [], set[int]()
    for toko in sampel:
        kecamatan = kota.kecamatan[kota.toko_blok[toko]]
        calon = [int(b) for b in kosong if kota.kecamatan[b] == kecamatan and b not in terpakai]
        jumlah = min(KONTROL_PER_SAMPEL, len(calon))
        kontrol = tuple(int(b) for b in acak.choice(calon, jumlah, replace=False)) if calon else ()
        terpakai.update(kontrol)
        hasil.append(Pasangan(toko, kontrol))
    return hasil


def bagi(pasangan: list[Pasangan]) -> tuple[list[Pasangan], list[Pasangan]]:
    batas = round(len(pasangan) * PORSI_KALIBRASI)
    return pasangan[:batas], pasangan[batas:]


def bentuk_bawaan(kota: Kota) -> Skor:
    bentuk = {k: v for k, v in kota.parameter["kompetitor"].items() if k != "radius_m"}
    return lambda kepadatan: nilai_kompetitor(kepadatan, **bentuk)


def monoton(kepadatan: Angka) -> Angka:
    """Hipotesis pembanding: makin padat makin buruk."""
    return 100 - persentil(kepadatan)


def nilai_skor(
    kota: Kota,
    pasangan: list[Pasangan],
    bobot: dict[str, float] | None = None,
    bentuk: Skor | None = None,
) -> tuple[Angka, Angka]:
    """Skor setiap toko mapan dan skor pembandingnya (satu baris per toko, kosong = NaN).

    Toko yang dinilai dikeluarkan dulu dari kepadatan kompetitor, supaya tidak menilai dirinya
    sendiri.
    """
    bobot = bobot or kota.parameter["bobot"][JENIS]
    bentuk = bentuk or bentuk_bawaan(kota)
    tarikan = kota.tarikan()
    kepadatan = tarikan.sum(axis=1)
    semua = skor_total({**kota.nilai, "kompetitor": bentuk(kepadatan)}, bobot)
    mapan = np.empty(len(pasangan))
    kontrol = np.full((len(pasangan), KONTROL_PER_SAMPEL), np.nan)
    for i, p in enumerate(pasangan):
        blok = kota.toko_blok[p.toko]
        # Sisa pembulatan tidak boleh membuat Blok kosong dianggap punya kompetitor.
        tanpa_diri = np.where(
            np.isclose(kepadatan, tarikan[:, p.toko]), 0, kepadatan - tarikan[:, p.toko]
        )
        mapan[i] = skor_total({**kota.nilai, "kompetitor": bentuk(tanpa_diri)}, bobot)[blok]
        kontrol[i, : len(p.kontrol)] = semua[list(p.kontrol)]
    return mapan, kontrol


def auc(mapan: Angka, kontrol: Angka) -> float:
    """Peluang satu toko mapan bernilai lebih tinggi daripada satu pembanding acak."""
    kontrol = kontrol[~np.isnan(kontrol)]
    selisih = mapan[:, None] - kontrol[None, :]
    return float(((selisih > 0) + (selisih == 0) / 2).mean())


def selang(
    mapan: Angka, kontrol: Angka, ukur: Callable[[Angka, Angka], float]
) -> tuple[float, float]:
    """Selang kepercayaan 95%. Toko diambil ulang bersama pembandingnya."""
    acak = np.random.default_rng(SEED)
    hasil = []
    for _ in range(ULANGAN):
        i = acak.integers(0, len(mapan), len(mapan))
        hasil.append(ukur(mapan[i], kontrol[i]))
    bawah, atas = np.percentile(hasil, [2.5, 97.5])
    return float(bawah), float(atas)


def tanpa(bobot: dict[str, float], faktor: str) -> dict[str, float]:
    sisa = 100 - bobot[faktor]
    return {k: 0.0 if k == faktor else v * 100 / sisa for k, v in bobot.items()}


def tabel_hasil(kota: Kota, pasangan: list[Pasangan]) -> str:
    bobot = kota.parameter["bobot"][JENIS]
    baris = ["| Skor | AUC | Selang 95% |", "| --- | --- | --- |"]

    def tambah(nama: str, **ubah: Any) -> tuple[Angka, Angka]:
        m, k = nilai_skor(kota, pasangan, **ubah)
        bawah, atas = selang(m, k, auc)
        baris.append(f"| {nama} | {auc(m, k):.3f} | {bawah:.3f} sampai {atas:.3f} |")
        return m, k

    mapan, kontrol = tambah("Penuh, seperti di aplikasi")
    tambah("Tanpa Faktor Kompetitor", bobot=tanpa(bobot, "kompetitor"))
    tambah("Kompetitor monoton (makin padat makin buruk)", bentuk=monoton)
    for f in FAKTOR:
        if f != "kompetitor":
            tambah(f"Tanpa Faktor {f}", bobot=tanpa(bobot, f))

    kepekaan = [
        auc(*nilai_skor(kota, pasangan, bobot=sesuaikan_bobot(bobot, {f: bobot[f] + geser})))
        for f in FAKTOR
        for geser in (-GESER_MAKS, GESER_MAKS)
    ]

    def beda_median(m: Angka, k: Angka) -> float:
        return float(np.median(m) - np.nanmedian(k))

    bawah, atas = selang(mapan, kontrol, beda_median)
    jumlah_kontrol = int((~np.isnan(kontrol)).sum())
    ringkas = (
        f"- Sampel: {len(mapan)} coffee shop mapan dan {jumlah_kontrol} Blok pembanding.\n"
        f"- Selisih median skor: {beda_median(mapan, kontrol):.1f} poin "
        f"(selang 95%: {bawah:.1f} sampai {atas:.1f}).\n"
        f"- Bila bobot digeser {GESER_MAKS} poin, AUC berada di antara "
        f"{min(kepekaan):.3f} dan {max(kepekaan):.3f}."
    )
    return _koma("\n".join(baris) + "\n\n" + ringkas)


def _koma(teks: str) -> str:
    """Tulis desimal dengan koma."""
    return re.sub(r"(\d)\.(\d)", r"\1,\2", teks)


def baca_kota(koneksi: psycopg.Connection) -> Kota:
    ambil = koneksi.execute("select isi from tm.parameter where aktif").fetchone()
    if ambil is None:
        raise SystemExit("Database belum diisi. Jalankan `npm run data`.")
    parameter = ambil[0]
    baris = koneksi.execute(
        """
        select s.id, k.kecamatan, st_x(s.pusat), st_y(s.pusat),
               (select jsonb_object_agg(f.faktor, f.nilai) from tm.faktor_sel f
                where f.sel_id = s.id and f.jenis_usaha = %s and f.radius_m = %s)
        from tm.sel s join tm.kelurahan k on k.id = s.kelurahan_id
        where s.status_lahan <> 'tidak_layak' order by s.id
        """,
        (JENIS, parameter["radius_bawaan_m"]),
    ).fetchall()
    toko = koneksi.execute(
        """
        select o.osm_id, st_x(p.titik), st_y(p.titik),
               (select s.id from tm.sel s
                where st_covers(s.geom, st_transform(p.titik, 4326)) limit 1)
        from tm.objek o, lateral (select st_centroid(o.geom) as titik) p
        where o.jenis_usaha = %s order by o.osm_id
        """,
        (JENIS,),
    ).fetchall()
    urutan = {b[0]: i for i, b in enumerate(baris)}
    return Kota(
        kecamatan=np.array([b[1] for b in baris]),
        xy=np.array([b[2:4] for b in baris], dtype=float),
        nilai={f: np.array([b[4][f] for b in baris], dtype=float) for f in FAKTOR},
        toko_id=[t[0] for t in toko],
        toko_xy=np.array([t[1:3] for t in toko], dtype=float),
        toko_blok=np.array([urutan.get(t[3], -1) for t in toko]),
        parameter=parameter,
    )


def baca_sampel(kota: Kota) -> list[int]:
    if not SAMPEL.exists():
        raise SystemExit("Belum ada sampel. Jalankan `npm run validasi -- kandidat` dulu.")
    with SAMPEL.open(encoding="utf-8-sig") as f:
        mapan = [
            b["osm_id"]
            for b in csv.DictReader(f)
            if b["buka_2_tahun"].strip().lower() == b["ramai"].strip().lower() == "ya"
        ]
    indeks = {t: i for i, t in enumerate(kota.toko_id)}
    dipakai = [indeks[t] for t in dict.fromkeys(mapan) if t in indeks]
    dinilai = [t for t in dipakai if kota.toko_blok[t] >= 0]
    print(
        f"{len(mapan)} coffee shop mapan, {len(dinilai)} di antaranya berada di Blok yang dinilai."
    )
    # Diacak sekali dengan seed tetap, supaya pembagiannya tidak mengikuti urutan berkas.
    return [int(t) for t in np.random.default_rng(SEED).permutation(sorted(dinilai))]


def tulis_kandidat(koneksi: psycopg.Connection) -> None:
    if SAMPEL.exists():
        raise SystemExit(f"{SAMPEL} sudah ada. Hapus sendiri bila memang ingin mengulang.")
    toko = koneksi.execute(
        """
        select o.osm_id, o.nama, k.nama from tm.objek o
        join tm.kelurahan k on st_covers(k.geom, st_transform(st_centroid(o.geom), 4326))
        where o.jenis_usaha = %s and o.nama is not null order by o.osm_id
        """,
        (JENIS,),
    ).fetchall()
    acak = np.random.default_rng(SEED).permutation(len(toko))[:JUMLAH_KANDIDAT]
    with SAMPEL.open("w", encoding="utf-8", newline="") as f:
        tulis = csv.writer(f, lineterminator="\n")
        tulis.writerow(KOLOM)
        tulis.writerows([*toko[i], "", "", ""] for i in acak)
    print(
        f"{len(acak)} kandidat ditulis ke {SAMPEL}.\n"
        "Periksa berurutan dari atas. Isi buka_2_tahun dan ramai dengan ya atau tidak, lalu "
        f"tulis sumbernya. Lanjutkan sampai minimal {MINIMAL} coffee shop berisi ya di keduanya."
    )


def main() -> None:
    perintah = sys.argv[1] if len(sys.argv) > 1 else ""
    if perintah not in ("kandidat", "kalibrasi", "uji"):
        raise SystemExit(__doc__)
    with psycopg.connect(pengaturan().database_url) as koneksi:
        if perintah == "kandidat":
            tulis_kandidat(koneksi)
            return
        kota = baca_kota(koneksi)
    sampel = baca_sampel(kota)
    if len(sampel) < MINIMAL and perintah == "uji":
        raise SystemExit(f"Sampel belum cukup: {len(sampel)} dari minimal {MINIMAL}.")
    if len(sampel) < 5:
        raise SystemExit("Isi dulu minimal 5 coffee shop mapan untuk mencoba kalibrasi.")
    kalibrasi, uji = bagi(pilih_kontrol(kota, sampel, np.random.default_rng(SEED)))
    if perintah == "kalibrasi":
        print("\nData kalibrasi. Angka ini bukan hasil akhir.\n")
        print(tabel_hasil(kota, kalibrasi))
        return
    if LAPORAN.exists():
        raise SystemExit(
            f"Data uji sudah pernah dibuka. Hasilnya ada di {LAPORAN} dan tidak dihitung ulang."
        )
    isi = (
        "# Hasil uji validasi skor\n\n"
        f"Dibuat {date.today().isoformat()} oleh `npm run validasi -- uji`, dari data uji yang "
        "tidak dipakai saat kalibrasi.\n\n"
        f"{tabel_hasil(kota, uji)}\n\n"
        "AUC 0,5 berarti skor tidak membedakan sama sekali. Hasil ini hanya menunjukkan "
        "kecocokan, bukan sebab-akibat. Toko yang sudah tutup tidak ikut tercatat, dan data "
        "OpenStreetMap belum tentu lengkap.\n"
    )
    LAPORAN.write_text(isi, encoding="utf-8", newline="\n")
    print(isi)


if __name__ == "__main__":
    main()
