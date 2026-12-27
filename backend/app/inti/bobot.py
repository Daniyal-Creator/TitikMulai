"""Pembatasan bobot usulan agen (Tech Spec 6.4). Tidak mengenal database, AI, maupun web."""

from collections.abc import Mapping

GESER_MAKS = 10


def sesuaikan_bobot(
    dasar: Mapping[str, float], usulan: Mapping[str, float], geser: float = GESER_MAKS
) -> dict[str, float]:
    """Jepit setiap bobot ke `dasar` ± `geser`, lalu paksa totalnya tetap 100."""
    lo = {k: max(0.0, v - geser) for k, v in dasar.items()}
    hi = {k: v + geser for k, v in dasar.items()}
    w = {k: min(hi[k], max(lo[k], usulan.get(k, dasar[k]))) for k in dasar}
    # Selisih dibebankan dulu ke Faktor yang tidak diusulkan, baru ke semuanya.
    for kandidat in ([k for k in w if k not in usulan], list(w)):
        sisa = 100 - sum(w.values())
        batas = hi if sisa > 0 else lo
        total = sum(abs(batas[k] - w[k]) for k in kandidat)
        if total and abs(sisa) > 1e-9:
            porsi = min(1.0, abs(sisa) / total)
            for k in kandidat:
                w[k] += (batas[k] - w[k]) * porsi
    hasil = {k: round(v, 2) for k, v in w.items()}
    # Sisa pembulatan ditaruh di Faktor yang masih punya ruang, kalau bisa yang tidak diusulkan.
    sisa = round(100 - sum(hasil.values()), 2)
    for k in sorted(hasil, key=lambda k: k in usulan):
        if lo[k] <= hasil[k] + sisa <= hi[k]:
            hasil[k] = round(hasil[k] + sisa, 2)
            break
    return hasil
