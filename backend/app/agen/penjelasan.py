"""Penjelasan hasil dengan templat, dipakai saat AI tidak tersedia."""

from typing import Any

from app.tools.dasar import NAMA_JENIS, RADIUS_KOMPETITOR_LUAS_M, RADIUS_KOMPETITOR_M, angka

# Pencarian kompetitor kedua, hanya dijalankan bila yang pertama terlalu sedikit.
KOMPETITOR_LUAS = "cari_kompetitor_luas"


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
        if jauh == 0:
            tercatat = f"belum mencatat {jenis} dalam {angka(RADIUS_KOMPETITOR_LUAS_M)} m"
        else:
            sedikit = f"hanya mencatat {angka(dekat)}" if dekat else "belum mencatat"
            tercatat = (
                f"{sedikit} {jenis} dalam {angka(RADIUS_KOMPETITOR_M)} m, sedangkan dalam "
                f"{angka(RADIUS_KOMPETITOR_LUAS_M)} m ada {angka(jauh)}"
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
