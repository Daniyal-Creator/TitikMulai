"""F4 lewat HTTP: Estimasi Omzet dan Persetujuan Asumsi."""

from concurrent.futures import ThreadPoolExecutor
from typing import Any

import psycopg
import pytest
from fastapi.testclient import TestClient
from kota_uji import PARAMETER, lokasi
from test_api_alur import Sesi


class SesiOmzet(Sesi):
    def sampai_asumsi(self) -> dict[str, Any]:
        self.ikuti()
        self.jalankan()
        self.log = [i for t, i in self.ikuti() if t == "tool_selesai"]
        isi = self.lihat()
        assert isi["status"] == "menunggu_asumsi"
        return isi["hasil"]

    def kirim(self, jalur: str, asumsi: dict[str, Any]) -> Any:
        return self.klien.post(f"/api/v1/sesi/{self.id}/{jalur}", json=asumsi, headers=self.kepala)


@pytest.fixture
def buka(klien_kota: TestClient, koneksi: psycopg.Connection) -> Any:
    def _buka(brief: str) -> SesiOmzet:
        return SesiOmzet(klien_kota, lokasi(koneksi, 125), brief)

    return _buka


def test_asumsi_bawaan_dari_modal_dan_data_bps(buka: Any) -> None:
    sesi = buka("coffee shop, modal 150 juta")
    hasil = sesi.sampai_asumsi()
    assert hasil["asumsi"] == {
        "daya_tarik": "sedang",
        "porsi_siang": 0.3,
        "belanja_per_orang": 40_000,
        "harga_per_transaksi": 25_000,
    }
    assert hasil["alasan_daya_tarik"] == "Modal Rp150 juta, jadi skala awalnya sedang."
    assert 0 < hasil["omzet"]["pesimis"] < hasil["omzet"]["moderat"] < hasil["omzet"]["optimis"]
    # Angkanya bisa ditelusuri di log.
    (log,) = [i for i in sesi.log if i["tool"] == "estimasi_omzet"]
    assert log["hasil"] == hasil["omzet"]
    assert "Rp" in log["ringkas"]


def test_modal_kecil_dan_besar_memberi_rentang_berbeda(buka: Any) -> None:
    kecil = buka("coffee shop, modal 30 juta").sampai_asumsi()
    besar = buka("coffee shop, modal 300 juta").sampai_asumsi()
    assert kecil["asumsi"]["daya_tarik"] == "kecil"
    assert besar["asumsi"]["daya_tarik"] == "besar"
    assert kecil["omzet"]["optimis"] < besar["omzet"]["optimis"]
    # Modal tidak memengaruhi skor.
    assert kecil["skor"] == besar["skor"]


def test_modal_yang_tidak_disebut_diberi_catatan(buka: Any) -> None:
    hasil = buka("buka kedai makanan").sampai_asumsi()
    assert hasil["asumsi"]["daya_tarik"] == "sedang"
    assert "belum disebut" in hasil["alasan_daya_tarik"]
    assert hasil["asumsi"]["belanja_per_orang"] == 160_000


def test_pratinjau_dihitung_server_tanpa_mengunci(buka: Any) -> None:
    sesi = buka("coffee shop")
    hasil = sesi.sampai_asumsi()
    ubah = {**hasil["asumsi"], "belanja_per_orang": 80_000}
    pratinjau = sesi.kirim("asumsi/pratinjau", ubah)
    assert pratinjau.status_code == 200
    assert pratinjau.json()["moderat"] == pytest.approx(2 * hasil["omzet"]["moderat"], abs=100_000)
    isi = sesi.lihat()
    assert isi["status"] == "menunggu_asumsi"
    assert isi["hasil"]["omzet"] == hasil["omzet"]


def test_persetujuan_mengunci_angka_dari_server(buka: Any, koneksi: psycopg.Connection) -> None:
    sesi = buka("coffee shop")
    hasil = sesi.sampai_asumsi()
    ubah = {**hasil["asumsi"], "daya_tarik": "besar", "porsi_siang": 0.5}
    pratinjau = sesi.kirim("asumsi/pratinjau", ubah).json()
    # Omzet kiriman browser diabaikan.
    with ThreadPoolExecutor(3) as kumpulan:
        kode = sorted(
            b.status_code
            for b in kumpulan.map(
                lambda _: sesi.kirim("asumsi", {**ubah, "omzet": {"moderat": 1}}), range(3)
            )
        )
    assert kode == [200, 409, 409]
    isi = sesi.lihat()
    assert isi["status"] == "membuat_laporan"
    assert isi["hasil"]["asumsi"] == ubah
    assert isi["hasil"]["omzet"] == pratinjau
    assert isi["hasil"]["skor"] == hasil["skor"]
    baris = koneksi.execute(
        "select keputusan, isi from tm.persetujuan where gerbang = 'asumsi'"
    ).fetchall()
    assert baris == [("setuju", ubah)]
    terkunci = [k for k in isi["kejadian"] if k["isi"].get("tool") == "estimasi_omzet"][-1]
    assert terkunci["isi"]["hasil"] == pratinjau
    # Setelah dikunci, tidak bisa diubah lagi.
    assert sesi.kirim("asumsi", hasil["asumsi"]).status_code == 409
    assert sesi.kirim("asumsi/pratinjau", hasil["asumsi"]).status_code == 409


def test_asumsi_belum_bisa_disetujui_sebelum_ada_hasil(buka: Any) -> None:
    sesi = buka("coffee shop")
    sesi.ikuti()
    asumsi = {
        "daya_tarik": "sedang",
        "porsi_siang": 0.3,
        "belanja_per_orang": 40_000,
        "harga_per_transaksi": 25_000,
    }
    assert sesi.kirim("asumsi", asumsi).status_code == 409
    assert sesi.kirim("asumsi/pratinjau", asumsi).status_code == 409


@pytest.mark.parametrize(
    "ubah",
    [
        {"daya_tarik": "raksasa"},
        {"porsi_siang": 1.2},
        {"porsi_siang": -0.1},
        {"belanja_per_orang": 0},
        {"harga_per_transaksi": 0},
        {"harga_per_transaksi": 10**9},
    ],
)
def test_asumsi_yang_tidak_masuk_akal_ditolak(buka: Any, ubah: dict[str, Any]) -> None:
    sesi = buka("coffee shop")
    hasil = sesi.sampai_asumsi()
    for jalur in ("asumsi", "asumsi/pratinjau"):
        assert sesi.kirim(jalur, {**hasil["asumsi"], **ubah}).status_code == 422


def test_ambang_modal_mengikuti_jenis_usaha() -> None:
    ambang = PARAMETER["omzet"]["ambang_modal"]
    assert ambang == {
        "coffee_shop": [50_000_000, 200_000_000],
        "kedai_makanan": [30_000_000, 150_000_000],
    }
