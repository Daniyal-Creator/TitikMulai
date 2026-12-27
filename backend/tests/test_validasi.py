"""Uji validasi skor pada kota buatan, tanpa database."""

import numpy as np
import pytest
from kota_uji import PARAMETER

from app.inti.skor import FAKTOR
from etl.validasi import (
    KONTROL_PER_SAMPEL,
    Kota,
    Pasangan,
    auc,
    bagi,
    nilai_skor,
    pilih_kontrol,
    selang,
    tabel_hasil,
    tanpa,
)


@pytest.fixture
def kota() -> Kota:
    """400 Blok berjarak 250 m. Toko ke-i berada di Blok ke-(i * 10)."""
    acak = np.random.default_rng(1)
    xy = np.array([(x * 250.0, y * 250.0) for x in range(20) for y in range(20)])
    blok = np.arange(0, 400, 10)
    return Kota(
        kecamatan=np.where(xy[:, 0] < 2500, "Barat", "Timur"),
        xy=xy,
        nilai={f: acak.uniform(0, 100, 400) for f in FAKTOR},
        toko_id=[f"node/{i}" for i in range(40)],
        toko_xy=xy[blok] + 20,
        toko_blok=blok,
        parameter=PARAMETER,
    )


def test_pembanding_kosong_sekecamatan_dan_tidak_berulang(kota: Kota) -> None:
    pasangan = pilih_kontrol(kota, list(range(40)), np.random.default_rng(1))
    semua = [b for p in pasangan for b in p.kontrol]
    assert len(semua) == len(set(semua)) == 40 * KONTROL_PER_SAMPEL
    assert not set(semua) & set(kota.toko_blok.tolist())
    for p in pasangan:
        assert set(kota.kecamatan[list(p.kontrol)]) == {kota.kecamatan[kota.toko_blok[p.toko]]}


def test_kalibrasi_dan_uji_tidak_beririsan(kota: Kota) -> None:
    kalibrasi, uji = bagi(pilih_kontrol(kota, list(range(40)), np.random.default_rng(1)))
    assert (len(kalibrasi), len(uji)) == (28, 12)
    assert not {b for p in kalibrasi for b in p.kontrol} & {b for p in uji for b in p.kontrol}


def test_toko_tidak_menilai_dirinya_sendiri(kota: Kota) -> None:
    """Skor toko sama dengan skor bila toko itu memang tidak pernah ada di data."""
    hanya_kompetitor = {f: 100.0 if f == "kompetitor" else 0.0 for f in FAKTOR}
    ((skor,), _) = nilai_skor(kota, [Pasangan(7, ())], bobot=hanya_kompetitor)
    sisa = [i for i in range(40) if i != 7]
    tanpa_toko = Kota(
        **{
            **vars(kota),
            "toko_id": [kota.toko_id[i] for i in sisa],
            "toko_xy": kota.toko_xy[sisa],
            "toko_blok": kota.toko_blok[sisa],
        }
    )
    _, kontrol = nilai_skor(
        tanpa_toko, [Pasangan(0, (int(kota.toko_blok[7]),))], bobot=hanya_kompetitor
    )
    assert skor == pytest.approx(kontrol[0, 0])


def test_toko_satu_satunya_dianggap_tanpa_kompetitor(kota: Kota) -> None:
    sendiri = Kota(
        **{**vars(kota), "toko_id": ["a"], "toko_xy": kota.toko_xy[:1], "toko_blok": np.array([0])}
    )
    bobot = {f: 100.0 if f == "kompetitor" else 0.0 for f in FAKTOR}
    ((skor,), _) = nilai_skor(sendiri, [Pasangan(0, ())], bobot=bobot)
    assert skor == PARAMETER["kompetitor"]["kosong"]


def test_auc() -> None:
    kontrol = np.array([[1.0, 2.0], [3.0, np.nan]])
    assert auc(np.array([5.0, 6.0]), kontrol) == 1
    assert auc(np.array([0.0]), kontrol) == 0
    assert auc(np.array([2.0]), kontrol) == 0.5


def test_selang_memuat_nilai_tengah_dan_selalu_sama() -> None:
    acak = np.random.default_rng(1)
    mapan, kontrol = acak.normal(1, 1, 40), acak.normal(0, 1, (40, 5))
    bawah, atas = selang(mapan, kontrol, auc)
    assert 0.5 < bawah < auc(mapan, kontrol) < atas < 1
    assert (bawah, atas) == selang(mapan, kontrol, auc)


def test_tanpa_faktor_tetap_seratus() -> None:
    bobot = tanpa(PARAMETER["bobot"]["coffee_shop"], "kompetitor")
    assert bobot["kompetitor"] == 0
    assert sum(bobot.values()) == pytest.approx(100)


def test_laporan_memuat_semua_yang_diminta_prd(kota: Kota) -> None:
    pasangan = pilih_kontrol(kota, list(range(40)), np.random.default_rng(1))
    isi = tabel_hasil(kota, pasangan)
    for teks in ("Penuh", "Tanpa Faktor Kompetitor", "monoton", "Tanpa Faktor magnet"):
        assert teks in isi
    assert "40 coffee shop mapan dan 200 Blok pembanding" in isi
    assert "Selisih median" in isi
