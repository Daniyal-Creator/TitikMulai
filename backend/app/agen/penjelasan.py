"""Penjelasan hasil dari Gemini, atau dari templat bila AI tidak tersedia atau angkanya salah."""

import json
import re
from collections.abc import Iterator
from typing import Any

from pydantic import BaseModel

from app.agen.llm import Llm
from app.tools.dasar import NAMA_JENIS, RADIUS_KOMPETITOR_M, angka

# Pencarian kompetitor kedua, hanya dijalankan bila yang pertama terlalu sedikit.
KOMPETITOR_LUAS = "cari_kompetitor_luas"

BATAS_JELASKAN_DETIK = 8.0
PANJANG_MAKS = 900
INSTRUKSI = """\
Kamu menjelaskan hasil penilaian lokasi kepada calon pemilik usaha yang awam. Tulis tiga sampai \
lima kalimat pendek dalam bahasa Indonesia sehari-hari, tanpa daftar dan tanpa format. Sapa \
dengan "kamu".
Sebutkan skornya, apa yang paling mendukung, apa yang paling lemah, dan satu saran yang bisa \
dilakukan. Sebutkan titik alternatif bila ada.
Hanya pakai angka yang tertulis di data, persis seperti tertulis. Jangan menghitung, membulatkan, \
atau mengubah satuannya. Tulis skor sebagai "71/100", bukan persen.
Skor menilai kecocokan lokasi. Jangan menyebut peluang berhasil, laba, omzet, atau jaminan."""

# Klaim yang tidak pernah dihitung aplikasi, dan tautan yang tidak pernah diminta.
TERLARANG = re.compile(
    r"peluang (?:\w+ )?(?:sukses|berhasil)|keberhasilan|dijamin|jaminan|pasti "
    r"|laba|untung|omzet|balik modal|https?:|www\.|\.com",
    re.I,
)
POLA_ANGKA = re.compile(r"\d+(?:[.,]\d+)*")


class Penjelasan(BaseModel):
    penjelasan: str


def _nilai(teks: str) -> float | None:
    """Baca angka gaya Indonesia. None bila bentuknya tidak dikenal."""
    if re.fullmatch(r"\d{1,3}(\.\d{3})+(,\d+)?|\d+(,\d+)?", teks):
        return float(teks.replace(".", "").replace(",", "."))
    return None


def _semua_angka(data: Any) -> Iterator[float]:
    if isinstance(data, dict):
        data = list(data.values())
    if isinstance(data, list):
        yield len(data)
        for isi in data:
            yield from _semua_angka(isi)
    elif isinstance(data, str):
        yield from (n for m in POLA_ANGKA.findall(data) if (n := _nilai(m)) is not None)
    elif isinstance(data, int | float) and not isinstance(data, bool):
        yield float(data)


def penjelasan_sah(teks: str, data: dict[str, Any]) -> bool:
    """Semua angka harus ada di hasil tool, dan persen hanya untuk Peringkat Kota."""
    if not teks or len(teks) > PANJANG_MAKS or TERLARANG.search(teks):
        return False
    boleh = {*_semua_angka(data), 100.0}
    if any(_nilai(m) not in boleh for m in POLA_ANGKA.findall(teks)):
        return False
    persen = re.findall(r"(\d+(?:[.,]\d+)*)\s*(?:%|persen)", teks)
    return all(_nilai(p) == data["peringkat_kota"] for p in persen)


async def jelaskan_dengan_ai(llm: Llm, hasil: dict[str, Any], jenis_usaha: str) -> str | None:
    """None bila AI tidak menjawab atau jawabannya tidak bisa dipercaya."""
    data = {
        "jenis_usaha": NAMA_JENIS[jenis_usaha],
        "skor": hasil["skor"],
        "label": hasil["label"],
        "peringkat_kota": hasil["peringkat_kota"],
        "arti_peringkat": "persentase titik lain di Kota Bogor yang skornya lebih rendah",
        "faktor": [
            {k: f[k] for k in ("label", "nilai", "keterangan", "estimasi")} for f in hasil["faktor"]
        ],
        "jumlah_kompetitor_500_m": hasil["jumlah_kompetitor"],
        "status_lahan": hasil["blok"]["status"],
        "penyebab_status": hasil["blok"]["penyebab"],
        "titik_alternatif": [
            {k: a[k] for k in ("nama", "skor", "jarak_m", "alasan")} for a in hasil["alternatif"]
        ],
        "sudah_terbaik_di_sekitar": hasil["sudah_terbaik"],
    }
    isi = json.dumps(data, ensure_ascii=False)
    jawaban = await llm.coba(
        lambda penyedia, model: penyedia.isi_skema(model, INSTRUKSI, isi, Penjelasan),
        BATAS_JELASKAN_DETIK,
    )
    if jawaban is None:
        return None
    teks = " ".join(jawaban[0].penjelasan.replace("*", "").split())
    return teks if penjelasan_sah(teks, data) else None


def jelaskan(hasil: dict[str, Any], jenis_usaha: str) -> str:
    urut = sorted(hasil["faktor"], key=lambda f: f["nilai"], reverse=True)
    kuat, lemah = urut[0], urut[-1]
    kalimat = [
        f"Skor titik ini {hasil['skor']}/100 ({hasil['label']}), lebih cocok dari "
        f"{hasil['peringkat_kota']}% titik lain di Kota Bogor untuk {NAMA_JENIS[jenis_usaha]}.",
        f"Yang paling mendukung: {kuat['label'].lower()}, dengan nilai {kuat['nilai']}/100. "
        f"Yang paling lemah: {lemah['label'].lower()}, dengan nilai {lemah['nilai']}/100.",
    ]
    if hasil["blok"]["status"] == "bersyarat":
        kalimat.append(
            f"Blok ini layak bersyarat karena {', '.join(hasil['blok']['penyebab'])}, "
            "jadi cek izin dan kondisinya di lapangan."
        )
    if hasil["sudah_terbaik"]:
        kalimat.append("Titik ini sudah yang terbaik di sekitarnya.")
    else:
        kalimat.append(
            f"Ada {len(hasil['alternatif'])} titik lain di sekitar dengan skor lebih tinggi."
        )
    return " ".join(kalimat)


def catatan_keterbatasan(tool: dict[str, dict[str, Any]], radius_m: int) -> list[str]:
    """Hal yang membuat hasil perlu dibaca lebih hati-hati."""
    catatan = []
    if luas := tool.get(KOMPETITOR_LUAS):
        jenis = NAMA_JENIS[luas["jenis_usaha"]]
        dekat, jauh = tool["cari_kompetitor"]["jumlah"], luas["jumlah"]
        radius_luas = angka(luas["radius_m"])
        if jauh == 0:
            tercatat = f"belum mencatat {jenis} dalam {radius_luas} m"
        else:
            sedikit = f"hanya mencatat {angka(dekat)}" if dekat else "belum mencatat"
            tercatat = (
                f"{sedikit} {jenis} dalam {angka(RADIUS_KOMPETITOR_M)} m, sedangkan dalam "
                f"{radius_luas} m ada {angka(jauh)}"
            )
        catatan.append(
            f"OpenStreetMap {tercatat}. Datanya bisa belum lengkap, jadi hitung langsung "
            "pesaing di lapangan."
        )
    if tool["query_penduduk"]["dekat_batas_kota"]:
        catatan.append(
            f"Sebagian area dalam {angka(radius_m)} m berada di luar Kota Bogor. Penduduk di "
            "sana tidak ikut dihitung, jadi angkanya bisa lebih rendah dari kenyataan."
        )
    return catatan
