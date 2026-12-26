import numpy as np
import pytest

from app.inti.alternatif import pilih_berjauhan
from app.inti.skor import FAKTOR, label_skor, nilai_kompetitor, persentil, skor_total

BOBOT = dict(zip(FAKTOR, (30, 20, 15, 15, 12, 8), strict=True))


def test_persentil_adalah_porsi_blok_lain_yang_lebih_kecil() -> None:
    assert persentil(np.array([10.0, 30.0, 20.0, 10.0, 40.0])).tolist() == [0, 75, 50, 0, 100]


def test_kompetitor_naik_datar_lalu_turun() -> None:
    nilai = nilai_kompetitor(np.arange(1.0, 102.0))
    assert nilai[0] == pytest.approx(40)
    assert np.all(np.diff(nilai[:61]) > 0)
    assert nilai[60:81] == pytest.approx(100)
    assert np.all(np.diff(nilai[80:]) < 0)
    assert nilai[100] == pytest.approx(20)


def test_kompetitor_kosong_di_seluruh_kota() -> None:
    assert nilai_kompetitor(np.zeros(5)).tolist() == [40] * 5


def test_banyaknya_blok_kosong_tidak_mengubah_nilai_blok_lain() -> None:
    ramai = np.arange(1.0, 12.0)
    nilai = nilai_kompetitor(np.concatenate([np.zeros(500), ramai]))
    assert nilai[:500].tolist() == [40] * 500
    assert nilai[500:] == pytest.approx(nilai_kompetitor(ramai))
    # Kluster sedang harus lebih baik daripada tempat tanpa kompetitor.
    assert nilai[506] == pytest.approx(100)


def test_skor_total_mengikuti_bobot() -> None:
    nilai = {f: np.array([0.0, 100.0]) for f in FAKTOR}
    nilai["aktivitas"] = np.array([100.0, 0.0])
    assert skor_total(nilai, BOBOT).tolist() == pytest.approx([30, 70])


@pytest.mark.parametrize("bobot", [{**BOBOT, "magnet": 9}, {"aktivitas": 100}])
def test_bobot_yang_salah_ditolak(bobot: dict[str, float]) -> None:
    with pytest.raises(ValueError, match="total 100"):
        skor_total({f: np.zeros(1) for f in FAKTOR}, bobot)


@pytest.mark.parametrize(
    ("skor", "label"),
    [
        (89.5, "Sangat cocok"),
        (89.4, "Cocok"),
        (59.6, "Cocok"),
        (59.4, "Cocok dengan catatan"),
        (39.4, "Kurang cocok"),
    ],
)
def test_label_memakai_skor_yang_dibulatkan(skor: float, label: str) -> None:
    assert label_skor(skor) == label


def test_alternatif_dipilih_dari_skor_tertinggi_dan_tidak_berdekatan() -> None:
    kandidat = [("a", 90, 0, 0), ("b", 89, 399, 0), ("c", 88, 400, 0), ("d", 70, 0, 900)]
    assert [k[0] for k in pilih_berjauhan(kandidat, jumlah=3, jarak_m=400)] == ["a", "c", "d"]
    assert [k[0] for k in pilih_berjauhan(kandidat, jumlah=2, jarak_m=400)] == ["a", "c"]
