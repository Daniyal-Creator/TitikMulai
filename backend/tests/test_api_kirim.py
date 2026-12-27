"""F5 bagian kedua: Persetujuan Aksi dan pengiriman WhatsApp, dengan pengirim tiruan."""

import asyncio
import logging
import threading
from concurrent.futures import ThreadPoolExecutor
from typing import Any
from urllib.parse import parse_qs
from uuid import uuid4

import httpx2
import psycopg
import pytest
from fastapi.testclient import TestClient
from kota_uji import lokasi
from test_api_asumsi import SesiOmzet

from app.config import Pengaturan, pengaturan
from app.laporan import pdf
from app.main import app
from app.tools.kirim_whatsapp import (
    HasilKirim,
    PengirimFonnte,
    buat_pengirim,
    normalkan_nomor,
    rapikan_nama,
    samarkan_nomor,
)

NOMOR = "6281234567403"
PENERIMA = {"nama": "Budi (mitra usaha)", "nomor": "0812-3456-7403"}


class PengirimPerekam:
    simulasi = False

    def __init__(self, url: str) -> None:
        self.url = url
        self.terkirim: list[tuple[str, str]] = []
        self.hasil: HasilKirim | Exception = HasilKirim(hasil="terkirim", id_pesan="1")
        # Diisi saat tes perlu menahan pengiriman di tengah jalan.
        self.dipanggil = threading.Event()
        self.tahan: threading.Event | None = None

    async def kirim(self, nomor: str, pesan: str) -> HasilKirim:
        self.terkirim.append((nomor, pesan))
        # Nomor sudah terhapus dan koneksi database sudah dikembalikan sebelum pesan dikirim.
        with psycopg.connect(self.url) as k:
            assert k.execute("select count(*) from tm.penerima_sementara").fetchone() == (0,)
        self.dipanggil.set()
        if self.tahan:
            await asyncio.to_thread(self.tahan.wait, 10)
        if isinstance(self.hasil, Exception):
            raise self.hasil
        return self.hasil


class SesiKirim(SesiOmzet):
    def sampai_aksi(self) -> dict[str, Any]:
        self.kirim("asumsi", self.sampai_asumsi()["asumsi"])
        self.ikuti()
        isi = self.lihat()
        assert isi["status"] == "menunggu_aksi"
        assert isi["kiriman"] is None
        return isi

    def tinjau(self, **ubah: str) -> Any:
        return self.klien.put(
            f"/api/v1/sesi/{self.id}/penerima", json={**PENERIMA, **ubah}, headers=self.kepala
        )

    def setuju(self, pratinjau_id: str, **kepala: str) -> Any:
        return self.klien.post(
            f"/api/v1/sesi/{self.id}/aksi",
            json={"keputusan": "kirim", "pratinjau_id": pratinjau_id},
            headers={**self.kepala, **kepala},
        )

    def batal(self) -> Any:
        return self.klien.post(
            f"/api/v1/sesi/{self.id}/aksi", json={"keputusan": "batal"}, headers=self.kepala
        )


@pytest.fixture
def pengirim(klien_kota: TestClient, url_uji: str, monkeypatch: pytest.MonkeyPatch) -> Any:
    monkeypatch.setattr(pdf, "jadi_pdf", lambda _: b"%PDF-tiruan")
    perekam = PengirimPerekam(url_uji)
    monkeypatch.setattr(app.state, "pengirim", perekam)
    return perekam


@pytest.fixture
def sesi(klien_kota: TestClient, koneksi: psycopg.Connection, pengirim: Any) -> SesiKirim:
    s = SesiKirim(
        klien_kota, {**lokasi(koneksi, 125), "nama": "Kunjungi situs-jahat.com"}, "coffee shop"
    )
    s.sampai_aksi()
    return s


def jejak_nomor(url: str) -> list[str]:
    """Semua tabel yang memuat nomor lengkap, termasuk checkpoint agen."""
    with psycopg.connect(url) as k:
        tabel = [t for (t,) in k.execute("select tablename from pg_tables where schemaname = 'tm'")]
        return [
            t
            for t in tabel
            if k.execute(
                f"select 1 from tm.{t} x where x::text ~ '81234567403' limit 1".encode()
            ).fetchone()
        ]


def test_pratinjau_sama_persis_dengan_yang_terkirim(
    sesi: SesiKirim, pengirim: Any, url_uji: str
) -> None:
    pratinjau = sesi.tinjau()
    assert pratinjau.status_code == 200, pratinjau.text
    isi = pratinjau.json()
    assert isi["nomor"] == NOMOR
    assert isi["simulasi"] is False
    # Meninjau saja tidak mengirim apa pun.
    assert pengirim.terkirim == []

    assert sesi.setuju(isi["id"]).json() == {"status": "selesai"}
    assert pengirim.terkirim == [(NOMOR, isi["pesan"])]
    keadaan = sesi.lihat()
    assert keadaan["status"] == "selesai"
    assert keadaan["kiriman"] == {
        "hasil": "terkirim",
        "nomor": "62812****403",
        "alasan": None,
        "simulasi": False,
    }
    log = [k for k in keadaan["kejadian"] if k["isi"].get("tool") == "kirim_whatsapp"]
    assert [k["tipe"] for k in log] == ["tool_mulai", "tool_selesai"]
    assert log[1]["isi"]["masukan"] == {"nomor": "62812****403"}
    assert jejak_nomor(url_uji) == []


def test_isi_pesan(sesi: SesiKirim) -> None:
    keadaan = sesi.lihat()
    pesan = sesi.tinjau().json()["pesan"]
    assert pesan.startswith("Halo Budi (mitra usaha), ini Laporan Lokasi")
    assert f"{keadaan['hasil']['skor']}/100 ({keadaan['hasil']['label']})" in pesan
    assert "bukan peluang usaha berhasil" in pesan
    # Nama tempat dari pengguna adalah teks bebas, jadi tidak ikut dikirim.
    assert "situs-jahat" not in pesan
    tautan = next(b for b in pesan.splitlines() if b.startswith("http"))
    assert tautan == f"http://localhost:3000{keadaan['laporan']}"


def test_klik_kirim_berkali_kali_hanya_mengirim_satu(sesi: SesiKirim, pengirim: Any) -> None:
    pratinjau = sesi.tinjau().json()["id"]
    with ThreadPoolExecutor(3) as kumpulan:
        kode = sorted(b.status_code for b in kumpulan.map(sesi.setuju, [pratinjau] * 3))
    assert kode == [200, 409, 409]
    assert len(pengirim.terkirim) == 1
    # Setelah terkirim, sesi ini tidak bisa mengirim lagi.
    assert sesi.tinjau().status_code == 409
    assert sesi.batal().status_code == 409


def test_batal_tidak_mengirim_dan_bersifat_final(
    sesi: SesiKirim, pengirim: Any, url_uji: str
) -> None:
    pratinjau = sesi.tinjau().json()["id"]
    assert jejak_nomor(url_uji) == ["penerima_sementara"]
    assert sesi.batal().json() == {"status": "selesai"}
    assert jejak_nomor(url_uji) == []
    assert sesi.setuju(pratinjau).status_code == 409
    assert sesi.tinjau().status_code == 409
    assert pengirim.terkirim == []
    keadaan = sesi.lihat()
    assert keadaan["status"] == "selesai"
    assert keadaan["kiriman"]["hasil"] == "batal"
    # Laporannya tetap bisa dibuka.
    assert sesi.klien.get(keadaan["laporan"]).status_code == 200


def test_batal_bisa_tanpa_mengisi_penerima(sesi: SesiKirim, pengirim: Any) -> None:
    assert sesi.batal().json() == {"status": "selesai"}
    assert pengirim.terkirim == []


def test_yang_terkirim_hanya_pratinjau_terbaru(sesi: SesiKirim, pengirim: Any) -> None:
    lama = sesi.tinjau().json()["id"]
    baru = sesi.tinjau(nomor="0857 1111 2222").json()
    for salah in (lama, str(uuid4())):
        balasan = sesi.setuju(salah)
        assert balasan.status_code == 409
        assert balasan.json()["kode"] == "PRATINJAU_TIDAK_BERLAKU"
    assert pengirim.terkirim == []
    # Penolakan tidak mengubah status, jadi pratinjau yang benar masih bisa dikirim.
    assert sesi.setuju(baru["id"]).status_code == 200
    assert pengirim.terkirim == [("6285711112222", baru["pesan"])]


def test_pengiriman_yang_ditolak_bisa_diperbaiki(
    sesi: SesiKirim, pengirim: Any, url_uji: str
) -> None:
    berhasil = pengirim.hasil
    pengirim.hasil = HasilKirim(hasil="gagal", alasan="Nomor ini tidak terdaftar di WhatsApp.")
    pratinjau = sesi.tinjau().json()["id"]
    assert sesi.setuju(pratinjau).json() == {"status": "menunggu_aksi"}
    keadaan = sesi.lihat()
    assert keadaan["kiriman"]["hasil"] == "gagal"
    assert keadaan["kiriman"]["alasan"] == "Nomor ini tidak terdaftar di WhatsApp."
    assert keadaan["kejadian"][-1]["tipe"] == "tool_gagal"
    assert jejak_nomor(url_uji) == []
    # Pratinjau lama sudah terpakai, jadi klik susulan tidak mengirim ulang.
    assert sesi.setuju(pratinjau).status_code == 409
    assert len(pengirim.terkirim) == 1

    pengirim.hasil = berhasil
    assert sesi.setuju(sesi.tinjau().json()["id"]).json() == {"status": "selesai"}
    assert sesi.lihat()["kiriman"]["hasil"] == "terkirim"


def test_galat_saat_mengirim_ditandai_belum_pasti(
    sesi: SesiKirim, pengirim: Any, url_uji: str, caplog: pytest.LogCaptureFixture
) -> None:
    pengirim.hasil = TimeoutError(f"target={NOMOR}")
    with caplog.at_level(logging.DEBUG):
        assert sesi.setuju(sesi.tinjau().json()["id"]).json() == {"status": "menunggu_aksi"}
    # Tidak diulang otomatis, karena pesannya mungkin sudah sampai.
    assert len(pengirim.terkirim) == 1
    assert sesi.ikuti()[-1][0] == "tool_gagal"
    assert len(pengirim.terkirim) == 1
    kiriman = sesi.lihat()["kiriman"]
    assert kiriman["hasil"] == "belum_pasti"
    assert "mungkin sudah sampai" in kiriman["alasan"]
    assert "81234567403" not in caplog.text
    assert jejak_nomor(url_uji) == []


def test_server_mati_saat_mengirim_tidak_dilanjutkan(
    sesi: SesiKirim, pengirim: Any, koneksi: psycopg.Connection
) -> None:
    pratinjau = sesi.tinjau().json()["id"]
    pengirim.tahan = threading.Event()
    with ThreadPoolExecutor(2) as kumpulan:
        kiriman = kumpulan.submit(sesi.setuju, pratinjau)
        assert pengirim.dipanggil.wait(10)
        # Selama dikirim, tab lain melihat statusnya dan tidak bisa ikut campur.
        assert sesi.lihat()["status"] == "mengirim"
        assert sesi.batal().status_code == 409
        assert sesi.tinjau().status_code == 409
        aliran = kumpulan.submit(sesi.ikuti)
        # Seolah-olah servernya mati lebih dari semenit yang lalu.
        koneksi.execute(
            "update tm.persetujuan set dibuat = now() - interval '61 seconds' "
            "where gerbang = 'aksi'"
        )
        koneksi.commit()
        assert aliran.result(10)[-1][0] == "tool_gagal"
        keadaan = sesi.lihat()
        assert keadaan["status"] == "menunggu_aksi"
        assert keadaan["kiriman"]["hasil"] == "belum_pasti"
        assert len(pengirim.terkirim) == 1
        pengirim.tahan.set()
        kiriman.result(10)


def test_penerima_yang_ditinggalkan_terhapus(
    sesi: SesiKirim, pengirim: Any, koneksi: psycopg.Connection, url_uji: str
) -> None:
    pratinjau = sesi.tinjau().json()["id"]
    koneksi.execute("update tm.penerima_sementara set kedaluwarsa = now() - interval '1 second'")
    koneksi.commit()
    assert sesi.setuju(pratinjau).json()["kode"] == "PRATINJAU_TIDAK_BERLAKU"
    assert pengirim.terkirim == []
    assert sesi.klien.get("/api/v1/sehat").status_code == 200
    assert jejak_nomor(url_uji) == []


def test_tidak_bisa_mengirim_sebelum_laporan_jadi(
    klien_kota: TestClient, koneksi: psycopg.Connection, pengirim: Any
) -> None:
    sesi = SesiKirim(klien_kota, lokasi(koneksi, 125), "coffee shop")
    sesi.sampai_asumsi()
    assert sesi.tinjau().status_code == 409
    assert sesi.setuju(str(uuid4())).status_code == 409
    assert sesi.batal().status_code == 409
    assert pengirim.terkirim == []


def test_token_sesi_wajib(sesi: SesiKirim, pengirim: Any) -> None:
    pratinjau = sesi.tinjau().json()["id"]
    assert sesi.setuju(pratinjau, Authorization="Bearer salah").status_code == 404
    assert pengirim.terkirim == []


def test_kuota_kirim_per_pengunjung(
    sesi: SesiKirim, pengirim: Any, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setattr(pengaturan(), "kuota_kirim_pengunjung", 1)
    pengirim.hasil = HasilKirim(hasil="gagal")
    assert sesi.setuju(sesi.tinjau().json()["id"], **{"X-Pengunjung": "a"}).status_code == 200
    balasan = sesi.setuju(sesi.tinjau().json()["id"], **{"X-Pengunjung": "a"})
    assert balasan.status_code == 429
    assert balasan.json()["kode"] == "KUOTA_HABIS"
    assert len(pengirim.terkirim) == 1
    # Statusnya tidak ikut berubah, jadi pengguna masih bisa membatalkan.
    assert sesi.batal().status_code == 200


def test_kuota_kirim_total(sesi: SesiKirim, pengirim: Any, monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(pengaturan(), "kuota_kirim_total", 0)
    assert sesi.setuju(sesi.tinjau().json()["id"]).status_code == 429
    assert pengirim.terkirim == []


def test_pengirim_bawaan_mengaku_simulasi(
    klien_kota: TestClient, koneksi: psycopg.Connection, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setattr(pdf, "jadi_pdf", lambda _: b"%PDF-tiruan")
    sesi = SesiKirim(klien_kota, lokasi(koneksi, 125), "coffee shop")
    sesi.sampai_aksi()
    pratinjau = sesi.tinjau().json()
    assert pratinjau["simulasi"] is True
    sesi.setuju(pratinjau["id"])
    keadaan = sesi.lihat()
    assert keadaan["kiriman"]["simulasi"] is True
    assert "tidak ada pesan" in keadaan["kejadian"][-1]["isi"]["ringkas"]


@pytest.mark.parametrize(
    ("ubah", "kode"),
    [({"nomor": "123"}, "NOMOR_TIDAK_VALID"), ({"nama": "  "}, "NAMA_TIDAK_VALID")],
)
def test_penerima_tidak_sah(sesi: SesiKirim, ubah: dict[str, str], kode: str) -> None:
    balasan = sesi.tinjau(**ubah)
    assert balasan.status_code == 422
    assert balasan.json()["kode"] == kode


@pytest.mark.parametrize(
    ("teks", "nomor"),
    [
        ("081234567403", NOMOR),
        ("+62 812-3456-7403", NOMOR),
        ("62812.3456.7403", NOMOR),
        ("(+62) 0812 3456 7403", NOMOR),
        ("81234567403", NOMOR),
        ("0251 8321 075", None),  # telepon rumah Bogor
        ("+1 415 555 0100", None),
        ("0812", None),
        ("08123456740312345", None),
        ("0812345674o3", None),
        ("081234567403,081234567404", None),
        ("", None),
    ],
)
def test_normalkan_nomor(teks: str, nomor: str | None) -> None:
    assert normalkan_nomor(teks) == nomor


@pytest.mark.parametrize(
    ("teks", "nama"),
    [
        ("  Budi   Santoso ", "Budi Santoso"),
        ("Budi (mitra usaha)", "Budi (mitra usaha)"),
        ("H.M. Nur'aini", "H. M. Nur'aini"),
        ("menang di situs.com", "menang di situs. com"),
        ("https://situs", None),
        ("Budi\n*PROMO*", None),
        ("a" * 41, None),
        ("", None),
    ],
)
def test_rapikan_nama(teks: str, nama: str | None) -> None:
    assert rapikan_nama(teks) == nama


def test_samarkan_nomor() -> None:
    assert samarkan_nomor(NOMOR) == "62812****403"


def test_alamat_publik(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("VERCEL_PROJECT_PRODUCTION_URL", "titikmulai.vercel.app")
    assert Pengaturan().alamat_publik == "https://titikmulai.vercel.app"
    monkeypatch.setenv("VERCEL", "1")
    monkeypatch.setenv("SECRET_KEY", "x" * 32)
    monkeypatch.setenv("ALAMAT_PUBLIK", "http://localhost:3000")
    with pytest.raises(ValueError, match="ALAMAT_PUBLIK"):
        Pengaturan()


def test_daftar_izin_menahan_nomor_lain(
    sesi: SesiKirim, monkeypatch: pytest.MonkeyPatch, url_uji: str
) -> None:
    monkeypatch.setattr(pengaturan(), "wa_mode", "daftar_izin")
    monkeypatch.setattr(pengaturan(), "wa_daftar_izin", "0857-1111-2222, 081234567403")
    assert sesi.tinjau(nomor="0813 0000 0000").json()["kode"] == "NOMOR_TIDAK_DIIZINKAN"
    assert jejak_nomor(url_uji) == []
    assert sesi.tinjau().status_code == 200
    monkeypatch.setattr(pengaturan(), "wa_daftar_izin", "")
    assert sesi.tinjau().status_code == 403


def fonnte(balas: Any) -> HasilKirim:
    async def _kirim() -> HasilKirim:
        return await PengirimFonnte("token-uji", httpx2.MockTransport(balas)).kirim(
            NOMOR, "Halo\nBudi"
        )

    return asyncio.run(_kirim())


def test_fonnte_mengirim_satu_permintaan() -> None:
    permintaan: list[httpx2.Request] = []

    def balas(r: httpx2.Request) -> httpx2.Response:
        permintaan.append(r)
        return httpx2.Response(200, json={"status": True, "id": ["80367170"], "process": "pending"})

    assert fonnte(balas) == HasilKirim(hasil="terkirim", id_pesan="80367170")
    (r,) = permintaan
    assert str(r.url) == "https://api.fonnte.com/send"
    assert r.headers["authorization"] == "token-uji"
    assert parse_qs(r.content.decode()) == {
        "target": [NOMOR],
        "message": ["Halo\nBudi"],
        "countryCode": ["62"],
    }


@pytest.mark.parametrize("kunci", ["status", "Status"])
def test_fonnte_menolak_dengan_kode_200(kunci: str, caplog: pytest.LogCaptureFixture) -> None:
    hasil = fonnte(lambda _: httpx2.Response(200, json={kunci: False, "reason": "target invalid"}))
    assert hasil.hasil == "gagal"
    assert "Periksa lagi nomornya" in (hasil.alasan or "")
    # Alasan teknis hanya masuk ke log server.
    hasil = fonnte(lambda _: httpx2.Response(200, json={kunci: False, "reason": "token invalid"}))
    assert "token" not in (hasil.alasan or "")
    assert "token invalid" in caplog.text


def test_fonnte_tidak_tersambung_berarti_pasti_gagal() -> None:
    def putus(_: httpx2.Request) -> httpx2.Response:
        raise httpx2.ConnectError("tidak tersambung")

    assert fonnte(putus).hasil == "gagal"


@pytest.mark.parametrize(
    "balasan", [httpx2.Response(502, text="<html>"), httpx2.Response(200, json={})]
)
def test_balasan_fonnte_yang_aneh_dianggap_belum_pasti(balasan: httpx2.Response) -> None:
    with pytest.raises((ValueError, KeyError)):
        fonnte(lambda _: balasan)


def test_pengirim_mengikuti_token() -> None:
    assert buat_pengirim(Pengaturan(_env_file=None, fonnte_token="")).simulasi  # type: ignore[call-arg]
    assert not buat_pengirim(Pengaturan(_env_file=None, fonnte_token="x")).simulasi  # type: ignore[call-arg]
