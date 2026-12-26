"""Penjelasan hasil dengan templat, dipakai saat AI tidak tersedia."""

from typing import Any

from app.tools.dasar import NAMA_JENIS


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
    return " ".join(kalimat)
