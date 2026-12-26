import pytest

from app.agen.penjelasan import KOMPETITOR_LUAS, catatan_keterbatasan, penjelasan_sah


@pytest.mark.parametrize(
    ("dekat", "jauh", "awal"),
    [
        (2, 9, "hanya mencatat 2 coffee shop dalam 500 m, sedangkan dalam 2.000 m ada 9."),
        (0, 9, "belum mencatat coffee shop dalam 500 m, sedangkan dalam 2.000 m ada 9."),
        (0, 0, "belum mencatat coffee shop dalam 2.000 m."),
    ],
)
def test_kalimat_data_tipis(dekat: int, jauh: int, awal: str) -> None:
    (catatan,) = catatan_keterbatasan(
        {
            "cari_kompetitor": {"jumlah": dekat},
            KOMPETITOR_LUAS: {"jumlah": jauh, "jenis_usaha": "coffee_shop", "radius_m": 2000},
            "query_penduduk": {"dekat_batas_kota": False},
        },
        1000,
    )
    assert catatan.startswith(f"OpenStreetMap {awal}")


DATA = {
    "skor": 71,
    "peringkat_kota": 86,
    "faktor": [{"nilai": 80, "keterangan": "Sekitar 25.187 mahasiswa dalam 1.000 m"}],
    "titik_alternatif": [{"nama": "Jalan Otista, SMAN 5", "skor": 88, "jarak_m": 250}],
}


@pytest.mark.parametrize(
    ("teks", "sah"),
    [
        ("Skornya 71/100, lebih cocok dari 86% titik lain.", True),
        ("Ada 25.187 mahasiswa dalam 1.000 m, dan titik lain bernilai 88.", True),
        ("Coba lihat Jalan Otista dekat SMAN 5, sekitar 250 m dari sini.", True),
        ("Ada 25.000 mahasiswa.", False),
        ("Ada 25,187 mahasiswa.", False),
        ("Skornya 71%.", False),
        ("Skornya 71 persen.", False),
        ("Peluang usaha berhasil besar.", False),
        ("Usahamu pasti ramai.", False),
        ("Labanya besar.", False),
        ("Pastikan kamu survei dulu.", True),
        ("Buka https://contoh.id sekarang.", False),
        ("", False),
        ("a " * 500, False),
    ],
)
def test_penjelasan_sah(teks: str, sah: bool) -> None:
    assert penjelasan_sah(teks, DATA) is sah
