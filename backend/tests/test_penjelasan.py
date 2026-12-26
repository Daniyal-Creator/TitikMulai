import pytest

from app.agen.penjelasan import KOMPETITOR_LUAS, catatan_keterbatasan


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
            KOMPETITOR_LUAS: {"jumlah": jauh, "jenis_usaha": "coffee_shop"},
            "query_penduduk": {"dekat_batas_kota": False},
        },
        1000,
    )
    assert catatan.startswith(f"OpenStreetMap {awal}")
