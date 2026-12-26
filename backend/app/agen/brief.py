"""Mengurai Brief Usaha. Parser aturan ini dipakai saat AI tidak tersedia."""

import re
from typing import Literal

from pydantic import BaseModel, Field

JenisUsaha = Literal["coffee_shop", "kedai_makanan"]
Target = Literal["mahasiswa", "pelajar", "pekerja", "keluarga", "wisatawan"]
WaktuBuka = Literal["pagi", "siang", "malam"]


class BriefTerurai(BaseModel):
    jenis_usaha: JenisUsaha | Literal["tidak_didukung", "tidak_disebut"]
    jenis_disebut: str | None = None
    modal_rupiah: int | None = Field(default=None, ge=0)
    target: list[Target] = []
    waktu_buka: WaktuBuka | None = None
    preferensi: list[str] = []


POLA_JENIS: dict[str, str] = {
    "coffee_shop": r"coffee ?shop|coffee|kopi|kafe|cafe|café|warkop|ngopi|espresso",
    "kedai_makanan": (
        r"makanan|rumah makan|tempat makan|restoran|resto|restaurant|warteg|kuliner|nasi|bakso"
        r"|mie|mi ayam|ayam|sate|soto|seblak|geprek|burger|pizza|dimsum|martabak|pecel|bubur"
    ),
    "tidak_didukung": (
        r"laundry|laundri|binatu|salon|barbershop|pangkas rambut|bengkel|cuci (?:mobil|motor)"
        r"|car ?wash|minimarket|toko \w+|butik|distro|apotek|klinik|kos(?:-kosan)?|kost"
        r"|fotokopi|konter|gym|pet ?shop|bimbel|percetakan"
    ),
}
# Kata umum yang baru dipakai bila tidak ada petunjuk lain.
POLA_UMUM = r"kedai|warung"
KATA_KERJA = r"\b(?:mem)?buka\b|\bbikin\b|\bbuat\b|\bmendirikan\b|\busaha\b"

POLA_TARGET: dict[Target, str] = {
    "mahasiswa": r"mahasiswa|mahasiswi|kampus|kuliahan",
    "pelajar": r"pelajar|siswa|siswi|anak sekolah|anak sma|anak smp",
    "pekerja": r"pekerja|karyawan|pegawai|kantoran|orang kantor|buruh",
    "keluarga": r"keluarga|anak-anak|ibu-ibu|orang tua",
    "wisatawan": r"wisatawan|turis|pelancong|wisata",
}

PENGALI = {
    "miliar": 1_000_000_000,
    "milyar": 1_000_000_000,
    "m": 1_000_000_000,
    "juta": 1_000_000,
    "jt": 1_000_000,
    "ribu": 1_000,
    "rb": 1_000,
    "k": 1_000,
}
POLA_UANG = re.compile(
    r"(?P<awal>(?:modal|budget|bujet|dana|anggaran)\D{0,20}?(?:\d[\d.,]*\s*-\s*)?)?"
    r"(?P<rp>rp\.?\s*)?(?P<angka>\d[\d.,]*)\s*(?P<satuan>miliar|milyar|juta|jt|ribu|rb|k|m)?\b",
    re.I,
)


def _angka(teks: str, ada_satuan: bool) -> float:
    """Baca angka gaya Indonesia: titik memisahkan ribuan, koma memisahkan desimal."""
    teks = teks.strip(".,")
    if "," in teks:
        teks = teks.replace(".", "").replace(",", ".")
    elif not (ada_satuan and re.fullmatch(r"\d+\.\d{1,2}", teks)):
        teks = teks.replace(".", "")
    return float(teks) if re.fullmatch(r"\d+(\.\d+)?", teks) else 0


def _modal(teks: str) -> int | None:
    setelah_kata_modal, besar = [], []
    for m in POLA_UANG.finditer(teks):
        satuan = (m["satuan"] or "").lower()
        # "200 m" biasanya jarak. "1,5 M" berarti miliar bila ada kata modal atau Rp.
        if satuan == "m" and not (m["awal"] or m["rp"]):
            continue
        nilai = round(_angka(m["angka"], bool(satuan)) * PENGALI.get(satuan, 1))
        if m["awal"] and (satuan or nilai >= 100_000):
            setelah_kata_modal.append(nilai)
        elif nilai >= 1_000_000:
            besar.append(nilai)
    if setelah_kata_modal:
        return setelah_kata_modal[0]
    return max(besar, default=None)


def _jenis(teks: str) -> tuple[str, str | None]:
    """Jenis Usaha yang pertama disebut setelah kata seperti "buka", bila kata itu ada."""
    sebutan = sorted(
        (m.start(), jenis, m.group())
        for jenis, pola in POLA_JENIS.items()
        for m in re.finditer(rf"\b(?:{pola})\b", teks)
    )
    kerja = re.search(KATA_KERJA, teks)
    if kerja:
        sebutan = [s for s in sebutan if s[0] >= kerja.end()] or sebutan
    if sebutan:
        _, jenis, kata = sebutan[0]
        return jenis, kata if jenis == "tidak_didukung" else None
    if re.search(rf"\b(?:{POLA_UMUM})\b", teks):
        return "kedai_makanan", None
    return "tidak_disebut", None


def urai_dengan_aturan(brief: str) -> BriefTerurai:
    teks = brief.lower()
    jenis, disebut = _jenis(teks)
    waktu = re.search(r"\b(pagi|siang|malam)\b", teks)
    return BriefTerurai.model_validate(
        {
            "jenis_usaha": jenis,
            "jenis_disebut": disebut,
            "modal_rupiah": _modal(brief),
            "target": [t for t, p in POLA_TARGET.items() if re.search(rf"\b(?:{p})\b", teks)],
            "waktu_buka": waktu.group() if waktu else None,
        }
    )
