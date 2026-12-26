"""Parser brief tanpa AI."""

import pytest

from app.agen.brief import urai_dengan_aturan


@pytest.mark.parametrize(
    ("teks", "jenis"),
    [
        ("Buka coffee shop, modal 150 juta, target mahasiswa", "coffee_shop"),
        ("mau bikin kedai kopi kecil", "coffee_shop"),
        ("Kafe untuk nongkrong sambil jual makanan berat", "coffee_shop"),
        ("buka warung nasi padang", "kedai_makanan"),
        ("Kedai seblak dekat sekolah", "kedai_makanan"),
        ("ingin buka laundry", "tidak_didukung"),
        ("mau buka laundry di dekat coffee shop", "tidak_didukung"),
        ("di sebelah salon, saya mau buka kopi keliling", "coffee_shop"),
        ("modal 50 juta, target mahasiswa", "tidak_disebut"),
        ("saya punya saudara yang makannya banyak", "tidak_disebut"),
    ],
)
def test_jenis_usaha(teks: str, jenis: str) -> None:
    assert urai_dengan_aturan(teks).jenis_usaha == jenis


def test_jenis_yang_tidak_didukung_disebutkan() -> None:
    assert urai_dengan_aturan("Buka Laundry kiloan").jenis_disebut == "laundry"


@pytest.mark.parametrize(
    ("teks", "modal"),
    [
        ("modal 150 juta", 150_000_000),
        ("modal 150jt", 150_000_000),
        ("Rp150.000.000", 150_000_000),
        ("dana Rp 1,5 miliar", 1_500_000_000),
        ("budget 1.5 M", 1_500_000_000),
        ("modal sekitar 7,5 juta", 7_500_000),
        ("modal 800 ribu", 800_000),
        ("modal 100-150 juta", 150_000_000),
        # Harga jual dan jarak bukan modal.
        ("kopi 25 ribu per gelas, modal 80 juta", 80_000_000),
        ("jual kopi 25 ribu, 200 m dari kampus", None),
        ("buka coffee shop", None),
    ],
)
def test_modal(teks: str, modal: int | None) -> None:
    assert urai_dengan_aturan(teks).modal_rupiah == modal


def test_target_dan_waktu_buka() -> None:
    brief = urai_dengan_aturan("Coffee shop target keluarga dan pekerja kantor, buka malam")
    assert brief.target == ["pekerja", "keluarga"]
    assert brief.waktu_buka == "malam"
    # "mahasiswa" mengandung kata "siswa", tetapi bukan pelajar.
    assert urai_dengan_aturan("target mahasiswa").target == ["mahasiswa"]
