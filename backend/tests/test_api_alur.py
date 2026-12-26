"""F2 dan F3 lewat HTTP: dari brief, Persetujuan Rencana, sampai skor. Semuanya tanpa AI."""

import json
from concurrent.futures import ThreadPoolExecutor
from typing import Any

import psycopg
import pytest
from fastapi.testclient import TestClient
from kota_uji import PARAMETER, lokasi

BRIEF = "Buka coffee shop, modal 150 juta, target mahasiswa"
TOOL_ANALISIS = [
    "query_penduduk",
    "cari_pusat_aktivitas",
    "cari_kompetitor",
    "hitung_akses",
    "klasifikasi_blok",
    "hitung_skor",
]


class Sesi:
    """Pengguna yang mengikuti satu sesi, seperti yang dilakukan frontend."""

    def __init__(self, klien: TestClient, titik: dict[str, float], brief: str = BRIEF) -> None:
        self.klien = klien
        balasan = klien.post("/api/v1/sesi", json={"brief": brief, **titik})
        assert balasan.status_code == 201, balasan.text
        self.id = balasan.json()["id"]
        self.kepala = {"Authorization": f"Bearer {balasan.json()['token']}"}
        self.terakhir = 0

    def lihat(self) -> dict[str, Any]:
        balasan = self.klien.get(f"/api/v1/sesi/{self.id}", headers=self.kepala)
        assert balasan.status_code == 200, balasan.text
        return balasan.json()

    def ikuti(self) -> list[tuple[str, dict[str, Any]]]:
        """Baca aliran kejadian sampai server menutupnya di gerbang berikutnya."""
        kejadian, tipe = [], ""
        with self.klien.stream(
            "GET",
            f"/api/v1/sesi/{self.id}/kejadian",
            headers={**self.kepala, "Last-Event-ID": str(self.terakhir)},
        ) as aliran:
            assert aliran.status_code == 200
            assert aliran.headers["content-type"].startswith("text/event-stream")
            for baris in aliran.iter_lines():
                if baris.startswith("id: "):
                    self.terakhir = int(baris[4:])
                elif baris.startswith("event: "):
                    tipe = baris[7:]
                elif baris.startswith("data: "):
                    kejadian.append((tipe, json.loads(baris[6:])))
        return kejadian

    def jalankan(self, **ubah: Any) -> Any:
        rencana = self.lihat()["rencana"]
        isi = {k: rencana[k] for k in ("bobot", "radius_analisis_m", "radius_cari_m")}
        return self.klien.post(
            f"/api/v1/sesi/{self.id}/rencana", json={**isi, **ubah}, headers=self.kepala
        )


@pytest.fixture
def sesi(klien_kota: TestClient, koneksi: psycopg.Connection) -> Sesi:
    return Sesi(klien_kota, lokasi(koneksi, 125))


def tool(kejadian: list[tuple[str, dict[str, Any]]], tipe: str = "tool_selesai") -> list[str]:
    return [isi["tool"] for t, isi in kejadian if t == tipe]


def test_agen_berhenti_di_persetujuan_rencana(sesi: Sesi) -> None:
    kejadian = sesi.ikuti()
    isi = sesi.lihat()
    assert isi["status"] == "menunggu_rencana"
    assert isi["rencana"]["bobot"] == PARAMETER["bobot"]["coffee_shop"]
    assert isi["rencana"]["mode"] == "bawaan"
    assert isi["rencana"]["langkah"] == TOOL_ANALISIS
    # Titik sudah diperiksa, tetapi belum ada tool analisis yang berjalan.
    assert tool(kejadian) == ["cek_wilayah_layanan"]
    assert isi["hasil"] is None


def test_setelah_disetujui_skor_tampil_dan_semua_angkanya_ada_di_log(sesi: Sesi) -> None:
    sesi.ikuti()
    assert sesi.jalankan().status_code == 200
    kejadian = sesi.ikuti()
    assert tool(kejadian, "tool_mulai") == TOOL_ANALISIS
    assert tool(kejadian) == TOOL_ANALISIS

    isi = sesi.lihat()
    assert isi["status"] == "menunggu_asumsi"
    hasil = isi["hasil"]
    # Semua Faktor bernilai 80, kecuali Penduduk (bobot 15) yang bernilai 20.
    assert hasil["skor"] == 71
    assert hasil["label"] == "Cocok"
    assert hasil["peringkat_kota"] == 100
    assert len(hasil["faktor"]) == 6
    assert sum(f["kontribusi"] for f in hasil["faktor"]) == pytest.approx(71, abs=0.1)
    assert all(f["sumber"] for f in hasil["faktor"])

    log = {i["tool"]: i for t, i in kejadian if t == "tool_selesai"}
    assert log["hitung_skor"]["hasil"]["faktor"] == hasil["faktor"]
    assert "71/100" in log["hitung_skor"]["ringkas"]
    assert log["query_penduduk"]["hasil"]["jumlah"] == 100
    assert log["cari_kompetitor"]["hasil"]["jumlah"] == hasil["jumlah_kompetitor"] == 1
    assert log["cari_pusat_aktivitas"]["hasil"]["populasi_siang"] == 5000
    assert log["hitung_akses"]["hasil"] == {"jarak_jalan_m": 100, "jarak_transit_m": 100}
    assert all(i["durasi_ms"] >= 0 for i in log.values())


def test_bobot_dan_radius_dari_pengguna_dipakai(sesi: Sesi) -> None:
    sesi.ikuti()
    bobot = {
        "aktivitas": 0,
        "kompetitor": 0,
        "penduduk": 100,
        "daya_beli": 0,
        "akses": 0,
        "magnet": 0,
    }
    assert sesi.jalankan(bobot=bobot, radius_analisis_m=500).status_code == 200
    kejadian = sesi.ikuti()
    hasil = sesi.lihat()["hasil"]
    assert hasil["skor"] == 20
    assert hasil["label"] == "Kurang cocok"
    assert hasil["peringkat_kota"] == 0
    masukan = {i["tool"]: i["masukan"] for t, i in kejadian if t == "tool_selesai"}
    assert masukan["query_penduduk"] == {"radius_m": 500}
    # Kompetitor selalu dihitung dalam 500 m.
    assert masukan["cari_kompetitor"] == {"radius_m": 500}


@pytest.mark.parametrize(
    "ubah",
    [
        {"bobot": {**PARAMETER["bobot"]["coffee_shop"], "aktivitas": 31}},
        {"bobot": {**PARAMETER["bobot"]["coffee_shop"], "aktivitas": -10, "magnet": 48}},
        {"bobot": {"aktivitas": 100}},
        {"radius_analisis_m": 700},
        {"radius_analisis_m": 5000},
    ],
)
def test_rencana_yang_tidak_sah_ditolak_dan_bisa_diperbaiki(
    sesi: Sesi, ubah: dict[str, Any]
) -> None:
    sesi.ikuti()
    assert sesi.jalankan(**ubah).status_code == 422
    assert sesi.lihat()["status"] == "menunggu_rencana"
    assert sesi.jalankan().status_code == 200


def test_klik_ganda_hanya_menjalankan_analisis_sekali(sesi: Sesi) -> None:
    sesi.ikuti()
    with ThreadPoolExecutor(4) as kumpulan:
        kode = sorted(b.status_code for b in kumpulan.map(lambda _: sesi.jalankan(), range(4)))
    assert kode == [200, 409, 409, 409]
    # Dua tab yang mengikuti sesi yang sama tidak membuat pekerjaannya ganda.
    with ThreadPoolExecutor(2) as kumpulan:
        list(kumpulan.map(lambda _: sesi.ikuti(), range(2)))
    sesi.terakhir = 0
    assert tool(sesi.ikuti()) == ["cek_wilayah_layanan", *TOOL_ANALISIS]


def test_sambungan_ulang_hanya_menerima_yang_terlewat(sesi: Sesi) -> None:
    sesi.ikuti()
    sesi.jalankan()
    semua = sesi.ikuti()
    akhir = sesi.terakhir
    sesi.terakhir = akhir - 2
    assert sesi.ikuti() == semua[-2:]


def test_analisis_dilanjutkan_dari_langkah_terakhir_setelah_server_mati(
    sesi: Sesi, monkeypatch: pytest.MonkeyPatch
) -> None:
    from app.tools import daftar

    sesi.ikuti()
    sesi.jalankan()

    asli = daftar.TOOL["hitung_akses"]

    async def rusak(*_: Any, **__: Any) -> Any:
        raise RuntimeError("database terputus")

    monkeypatch.setitem(daftar.TOOL, "hitung_akses", rusak)
    kejadian = sesi.ikuti()
    assert tool(kejadian) == TOOL_ANALISIS[:3]
    # Dicoba dua kali sebelum menyerah, dan pesan teknisnya tidak dibocorkan.
    assert tool(kejadian, "tool_gagal") == ["hitung_akses", "hitung_akses"]
    assert "terputus" not in json.dumps(kejadian)
    assert sesi.lihat()["status"] == "gagal"

    monkeypatch.setitem(daftar.TOOL, "hitung_akses", asli)
    balasan = sesi.klien.post(f"/api/v1/sesi/{sesi.id}/lanjut", headers=sesi.kepala)
    assert balasan.status_code == 200
    # Tiga langkah pertama tidak diulang.
    assert tool(sesi.ikuti()) == TOOL_ANALISIS[3:]
    assert sesi.lihat()["status"] == "menunggu_asumsi"


def test_pekerjaan_server_yang_mati_diambil_alih(sesi: Sesi, url_uji: str) -> None:
    with psycopg.connect(url_uji) as k:
        k.execute(
            "update tm.sesi set pekerja = gen_random_uuid(), "
            "pekerja_sampai = now() + interval '1 second'"
        )
    # Menunggu hak server lama gugur, lalu mengerjakannya.
    sesi.ikuti()
    assert sesi.lihat()["status"] == "menunggu_rencana"


@pytest.mark.parametrize("kepala", [{}, {"Authorization": "Bearer salah"}])
def test_sesi_hanya_bisa_dibuka_dengan_tokennya(sesi: Sesi, kepala: dict[str, str]) -> None:
    for metode, jalur in [("GET", ""), ("GET", "/kejadian"), ("POST", "/lanjut")]:
        balasan = sesi.klien.request(metode, f"/api/v1/sesi/{sesi.id}{jalur}", headers=kepala)
        assert balasan.status_code == 404
        assert balasan.json()["kode"] == "SESI_TIDAK_ADA"
