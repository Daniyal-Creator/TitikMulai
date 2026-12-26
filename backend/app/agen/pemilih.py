"""Gemini memilih tool analisis berikutnya. Kode yang memeriksa, menjalankan, dan melengkapinya."""

import json
from typing import Any, TypedDict

from app.agen.llm import AlatLlm, Llm, Panggilan
from app.agen.penjelasan import KOMPETITOR_LUAS
from app.tools.dasar import NAMA_JENIS, RADIUS_KOMPETITOR_LUAS_M, RADIUS_KOMPETITOR_M

PUTARAN_MAKS = 8
BATAS_LOOP_DETIK = 25.0
RADIUS_PERLUASAN = (1000, 1500, RADIUS_KOMPETITOR_LUAS_M)

INSTRUKSI = """\
Kamu agen analisis lokasi usaha di Kota Bogor. Pilih tool yang perlu dijalankan berikutnya. \
Panggil beberapa sekaligus bila tidak saling menunggu, dan urutkan sesuai kebutuhannya.
- hitung_skor membutuhkan hasil query_penduduk, cari_pusat_aktivitas, cari_kompetitor, \
hitung_akses, dan klasifikasi_blok.
- cari_titik_alternatif membutuhkan hasil hitung_skor.
- Pencarian kompetitor pertama selalu 500 m. Bila hasilnya data_tipis, panggil cari_kompetitor \
sekali lagi dengan radius lebih besar.
Jawab hanya dengan memanggil tool."""

GUNA = {
    "query_penduduk": "Menghitung penduduk yang tinggal di sekitar titik.",
    "cari_pusat_aktivitas": "Mencari kampus, sekolah, dan kantor beserta jumlah orangnya.",
    "cari_kompetitor": "Mencari usaha sejenis di sekitar titik.",
    "hitung_akses": "Mengukur jarak ke jalan utama dan ke halte atau stasiun.",
    "klasifikasi_blok": "Memeriksa Status Lahan Blok dan jenis usaha terbaiknya.",
    "hitung_skor": "Menghitung skor kecocokan dan peringkat kota.",
    "cari_titik_alternatif": "Mencari titik di sekitar yang skornya lebih tinggi.",
}
PRASYARAT = {
    "hitung_skor": {
        "query_penduduk",
        "cari_pusat_aktivitas",
        "cari_kompetitor",
        "hitung_akses",
        "klasifikasi_blok",
    },
    "cari_titik_alternatif": {"hitung_skor"},
}

Hasil = dict[str, dict[str, Any]]


class Langkah(TypedDict):
    langkah: str
    # Hanya untuk perluasan kompetitor. Radius lainnya mengikuti rencana yang disetujui.
    radius_m: int | None


def perlu_diperluas(hasil: Hasil) -> bool:
    return bool(hasil.get("cari_kompetitor", {}).get("data_tipis")) and (
        KOMPETITOR_LUAS not in hasil
    )


def tertunda(wajib: list[str], hasil: Hasil) -> list[str]:
    """Langkah wajib yang belum selesai, dalam urutan bila dijalankan kode."""
    sisa = [t for t in wajib if t not in hasil]
    return [KOMPETITOR_LUAS, *sisa] if perlu_diperluas(hasil) else sisa


def periksa_panggilan(panggilan: list[Panggilan], wajib: list[str], hasil: Hasil) -> list[Langkah]:
    """Buang panggilan yang tidak diizinkan, berulang, atau prasyaratnya belum terpenuhi."""
    antrean: list[Langkah] = []
    selesai = set(hasil)
    for p in panggilan:
        langkah, radius = p.nama, None
        if langkah == "cari_kompetitor" and langkah in selesai:
            if not perlu_diperluas(hasil):
                continue
            langkah = KOMPETITOR_LUAS
            diminta = p.argumen.get("radius_m")
            radius = diminta if diminta in RADIUS_PERLUASAN else RADIUS_KOMPETITOR_LUAS_M
        elif langkah not in wajib:
            continue
        if langkah in selesai or not PRASYARAT.get(langkah, set()) <= selesai:
            continue
        selesai.add(langkah)
        antrean.append({"langkah": langkah, "radius_m": radius})
    return antrean


def _alat(wajib: list[str], hasil: Hasil) -> list[AlatLlm]:
    nama = [t for t in wajib if t not in hasil]
    if perlu_diperluas(hasil):
        nama.insert(0, "cari_kompetitor")
    radius = {
        "type": "object",
        "properties": {
            "radius_m": {
                "type": "integer",
                "enum": [RADIUS_KOMPETITOR_M, *RADIUS_PERLUASAN],
                "description": "Radius pencarian dalam meter.",
            }
        },
        "required": ["radius_m"],
    }
    return [AlatLlm(t, GUNA[t], radius if t == "cari_kompetitor" else None) for t in nama]


async def pilih_langkah(
    llm: Llm, brief: dict[str, Any], wajib: list[str], hasil: Hasil, sisa_detik: float
) -> list[Langkah]:
    """Antrean langkah berikutnya, atau kosong bila kode harus melanjutkan sendiri."""
    isi = json.dumps(
        {
            "jenis_usaha": NAMA_JENIS[brief["jenis_usaha"]],
            "target": brief["target"],
            "waktu_buka": brief["waktu_buka"],
            "langkah_rencana": wajib,
            "hasil_sejauh_ini": hasil,
        },
        ensure_ascii=False,
    )
    alat = _alat(wajib, hasil)
    jawaban = await llm.coba(
        lambda penyedia, model: penyedia.pilih_alat(model, INSTRUKSI, isi, alat), sisa_detik
    )
    return periksa_panggilan(jawaban[0], wajib, hasil) if jawaban else []
