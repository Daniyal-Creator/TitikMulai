"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { FileText, Home, LogIn, LogOut, PlusCircle, X } from "lucide-react";
import { DaftarAlternatif } from "@/components/dashboard/DaftarAlternatif";
import { DialogTitikDitolak } from "@/components/dashboard/DialogTitikDitolak";
import { LayerChips } from "@/components/dashboard/LayerChips";
import { LogTool } from "@/components/dashboard/LogTool";
import { PanelAgen } from "@/components/dashboard/PanelAgen";
import { PanelSkor } from "@/components/dashboard/PanelSkor";
import { SidebarAnalisis } from "@/components/dashboard/SidebarAnalisis";
import { StatCards } from "@/components/dashboard/StatCards";
import { TopBarAnalisis } from "@/components/dashboard/TopBarAnalisis";
import { createInitialSesi } from "@/lib/analisis-mock";
import { dariOmzet, tambahPesan } from "@/lib/analisis-machine";
import {
  GalatApi,
  buatSesi,
  cekTitik,
  lanjutkanSesi,
  pratinjauOmzet,
  setujuiAsumsi,
  setujuiRencana,
  type SesiBaru,
  type TitikPengganti,
} from "@/lib/api";
import {
  bacaRiwayat,
  keluarAkun,
  useAkun,
  useRiwayat,
  waktuRelatif,
  type ItemRiwayat,
} from "@/lib/penyimpanan";
import { useSesiServer } from "@/lib/use-sesi-server";
import type {
  AsumsiOmzet,
  LayerPeta,
  RencanaAgen,
  SesiAnalisis,
  TitikAlternatif,
  TitikKoordinat,
} from "@/lib/analisis-types";

const PetaUtama = dynamic(
  () => import("@/components/dashboard/PetaUtama").then((m) => m.PetaUtama),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full min-h-[420px] items-center justify-center bg-[#F0EFEB] text-[13px] text-[#8C8C88]">
        Memuat peta...
      </div>
    ),
  },
);

type TitikDitolak = {
  nama: string;
  alasan: string;
  pengganti: TitikPengganti | null;
};

// Penolakan yang bisa diselesaikan dengan memperbaiki brief.
const KODE_BRIEF = new Set(["BRIEF_KURANG", "JENIS_TIDAK_DIDUKUNG"]);

const DEFAULT_LAYERS = new Set<LayerPeta>(["titik_alternatif"]);

export default function DashboardPage() {
  const [sesi, setSesi] = useState<SesiAnalisis>(() => createInitialSesi());
  const [activeLayers, setActiveLayers] =
    useState<Set<LayerPeta>>(DEFAULT_LAYERS);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [panelMinimized, setPanelMinimized] = useState(false);

  useEffect(() => {
    const sync = () => {
      if (window.innerWidth < 1280) setSidebarCollapsed(true);
      if (window.innerWidth < 1024) setPanelMinimized(true);
    };
    sync();
    window.addEventListener("resize", sync);
    return () => window.removeEventListener("resize", sync);
  }, []);
  const [panelWide, setPanelWide] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [titikDitolak, setTitikDitolak] = useState<TitikDitolak | null>(null);
  const [mengirimBrief, setMengirimBrief] = useState(false);
  // Titik yang baru dipilih. Hasil lama tetap tampil sampai brief baru dikirim.
  const [titikBaru, setTitikBaru] = useState<TitikKoordinat | null>(null);
  const [fokus, setFokus] = useState<TitikAlternatif | null>(null);
  const [petaPenuh, setPetaPenuh] = useState(false);
  const aksesRef = useRef<SesiBaru | null>(null);
  const permintaanTitikRef = useRef(0);

  const beriTahu = useCallback(
    (judul: string, isi: string) =>
      setSesi((prev) => tambahPesan(prev, { peran: "sistem", judul, isi })),
    [],
  );
  const { ikuti: ikutiSesi, berhenti } = useSesiServer(
    setSesi,
    useCallback(
      (hilang: boolean) =>
        hilang
          ? beriTahu(
              "Analisis tidak ditemukan",
              "Analisis ini sudah tidak tersimpan di server. Kirim brief baru untuk memulai lagi.",
            )
          : beriTahu(
              "Sambungan terputus",
              "Server tidak bisa dihubungi. Analisismu tersimpan, coba lagi beberapa saat lagi.",
            ),
      [beriTahu],
    ),
  );

  const riwayat = useRiwayat();
  const akun = useAkun();

  const bersihkan = useCallback(() => {
    setTitikBaru(null);
    setFokus(null);
    setPetaPenuh(false);
  }, []);

  const bukaSesi = useCallback(
    (item: ItemRiwayat) => {
      bersihkan();
      aksesRef.current = item;
      setSesi({ ...createInitialSesi(), id: item.id, nama: item.nama });
      void ikutiSesi(item);
    },
    [bersihkan, ikutiSesi],
  );

  const mulaiBaru = useCallback(() => {
    berhenti();
    bersihkan();
    aksesRef.current = null;
    setSesi(createInitialSesi());
  }, [berhenti, bersihkan]);

  // Alamat halaman memuat id sesi, jadi memuat ulang membuka sesi yang sama. Efek ini juga
  // berjalan saat pengguna kembali dari halaman lain.
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("sesi");
    const item = bacaRiwayat().find((r) => r.id === id);
    if (item) bukaSesi(item);
    else mulaiBaru();
  }, [bukaSesi, mulaiBaru]);
  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      timersRef.current.forEach((t) => window.clearTimeout(t));
    };
  }, []);

  const schedule = (fn: () => void, ms: number) => {
    const t = window.setTimeout(fn, ms);
    timersRef.current.push(t);
  };

  const toggleLayer = (key: LayerPeta) => {
    setActiveLayers((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      // Kedua lapisan Peta Blok mewarnai Blok yang sama, jadi hanya satu yang tampil.
      if (key === "status_lahan") next.delete("jenis_usaha_terbaik");
      if (key === "jenis_usaha_terbaik") next.delete("status_lahan");
      return next;
    });
  };

  const canSubmitBrief =
    sesi.status === "belum_ada" ||
    sesi.status === "menunggu_rencana" ||
    sesi.status === "menunggu_asumsi" ||
    sesi.status === "selesai" ||
    sesi.status === "gagal";

  const pesanGalat = (galat: unknown) =>
    galat instanceof GalatApi ? galat.message : "Terjadi kesalahan. Coba lagi.";

  const handlePickPoint = async (titik: TitikKoordinat) => {
    // Titik analisis yang sudah berjalan tidak boleh berubah di tengah jalan.
    if (!canSubmitBrief || mengirimBrief) return;
    const urutan = ++permintaanTitikRef.current;
    try {
      const hasil = await cekTitik(titik.lat, titik.lon);
      // Abaikan jawaban lama bila pengguna sudah memilih Titik lain.
      if (urutan !== permintaanTitikRef.current) return;
      const nama = titik.nama ?? hasil.nama ?? "Titik dipilih di peta";
      if (!hasil.boleh) {
        setTitikDitolak({
          nama,
          alasan: hasil.pesan ?? "Titik ini tidak bisa dinilai.",
          pengganti: hasil.titik_terdekat,
        });
        return;
      }
      setTitikBaru({ ...titik, nama });
      if (sesi.status !== "belum_ada") {
        beriTahu(
          "Titik baru dipilih",
          `${nama}. Kirim brief lagi untuk menilainya.`,
        );
      }
    } catch (galat) {
      if (urutan !== permintaanTitikRef.current) return;
      beriTahu("Titik belum bisa diperiksa", pesanGalat(galat));
    }
  };

  const handleSubmitBrief = async (brief: string): Promise<boolean> => {
    const titik = titikBaru ?? sesi.titik;
    setSesi((prev) => tambahPesan(prev, { peran: "pengguna", isi: brief }));
    if (!titik) {
      setSesi((prev) =>
        tambahPesan(prev, {
          peran: "agen",
          judul: "Pilih titik dulu",
          isi: "Klik lokasi incaranmu di peta atau cari alamatnya di atas, lalu kirim brief-nya lagi.",
        }),
      );
      return false;
    }
    setMengirimBrief(true);
    try {
      const akses = await buatSesi(brief, titik);
      aksesRef.current = akses;
      bersihkan();
      window.history.replaceState(null, "", `/dashboard?sesi=${akses.id}`);
      setSesi((prev) => ({
        ...createInitialSesi(),
        id: akses.id,
        status: "menyusun_rencana",
        brief,
        titik,
        // Pesan brief yang barusan dikirim diganti versi server begitu datang.
        pesan: prev.pesan.map((p, i) =>
          i === prev.pesan.length - 1 ? { ...p, id: `${akses.id}-brief` } : p,
        ),
      }));
      void ikutiSesi(akses);
      return true;
    } catch (galat) {
      if (galat instanceof GalatApi && galat.titikTerdekat) {
        setTitikDitolak({
          nama: titik.nama ?? "Titik dipilih di peta",
          alasan: galat.message,
          pengganti: galat.titikTerdekat,
        });
        return false;
      }
      setSesi((prev) =>
        tambahPesan(prev, {
          peran: "agen",
          judul:
            galat instanceof GalatApi && KODE_BRIEF.has(galat.kode)
              ? "Agen butuh info tambahan"
              : galat instanceof GalatApi && galat.kode === "KUOTA_HABIS"
                ? "Batas harian tercapai"
                : "Brief belum terkirim",
          isi: pesanGalat(galat),
        }),
      );
      return false;
    } finally {
      setMengirimBrief(false);
    }
  };

  /** Kirim keputusan pengguna, lalu ikuti lagi agen di server. */
  const putuskan = async (
    kirim: (akses: SesiBaru) => Promise<unknown>,
    statusSementara?: SesiAnalisis["status"],
  ) => {
    const akses = aksesRef.current;
    if (!akses) return;
    try {
      await kirim(akses);
    } catch (galat) {
      // Sudah diputuskan di klik atau tab lain, jadi cukup diikuti.
      if (!(galat instanceof GalatApi && galat.kode === "STATUS_BERUBAH")) {
        beriTahu("Belum terkirim", pesanGalat(galat));
        return;
      }
    }
    if (statusSementara) {
      setSesi((prev) => ({ ...prev, status: statusSementara }));
    }
    void ikutiSesi(akses);
  };

  const handleJalankan = (rencana: RencanaAgen) =>
    void putuskan((akses) => setujuiRencana(akses, rencana), "menganalisis");

  const handleCobaLagi = () => void putuskan(lanjutkanSesi, "menganalisis");

  const handlePratinjauAsumsi = useCallback(
    async (asumsi: AsumsiOmzet, signal: AbortSignal) => {
      if (!aksesRef.current) throw new Error("Tidak ada sesi yang terbuka.");
      return dariOmzet(await pratinjauOmzet(aksesRef.current, asumsi, signal));
    },
    [],
  );

  const handleSetujuiAsumsi = (asumsi: AsumsiOmzet) =>
    void putuskan((akses) => setujuiAsumsi(akses, asumsi));

  const handleKirim = () => {
    setSesi((prev) => ({ ...prev, status: "mengirim" }));
    schedule(() => {
      setSesi((prev) => ({
        ...prev,
        status: "selesai",
        pesan: [
          ...prev.pesan,
          {
            id: "p-selesai",
            peran: "sistem",
            judul: "Selesai",
            isi: "Aksi kirim disetujui (simulasi). Tidak ada pengiriman nyata pada versi UI ini.",
            waktu: "10:23",
          },
        ],
      }));
    }, 900);
  };

  const handleBatalAksi = () => {
    setSesi((prev) => ({
      ...prev,
      status: "menunggu_aksi",
      pesan: [
        ...prev.pesan.filter((p) => p.id !== "p-batal"),
        {
          id: "p-batal",
          peran: "sistem",
          judul: "Aksi dibatalkan",
          isi: "Pengiriman dibatalkan. Tidak ada pesan yang dikirim.",
          waktu: "10:23",
        },
      ],
    }));
  };

  const handleDownload = () => {
    // UI-only placeholder
    window.alert(
      "Unduh laporan (contoh UI). Laporan PDF akan tersedia saat backend terhubung.",
    );
  };

  const sesiDiPeta = titikBaru ? { ...sesi, titik: titikBaru } : sesi;
  // Laporan Lokasi menyusul di ticket 12.
  const canDownload = false;
  const showResults = [
    "menunggu_asumsi",
    "membuat_laporan",
    "menunggu_aksi",
    "mengirim",
    "selesai",
  ].includes(sesi.status);
  return (
    <div className="min-h-[100dvh] bg-[#F7F7F6] text-[#1A1A1A] lg:h-[100dvh] lg:overflow-hidden">
      <div className="flex min-h-[100dvh] lg:h-full">
        <div className="hidden md:flex">
          <SidebarAnalisis
            collapsed={sidebarCollapsed}
            onToggle={() => setSidebarCollapsed((v) => !v)}
            active="dashboard"
            riwayat={riwayat}
            onBaru={mulaiBaru}
            onBuka={bukaSesi}
          />
        </div>

        <div className="flex min-w-0 flex-1 flex-col">
          <TopBarAnalisis
            canDownload={canDownload}
            onPickPlace={(p) =>
              handlePickPoint({
                lat: p.lat,
                lon: p.lon,
                nama: `${p.nama}, ${p.wilayah}`,
              })
            }
            onDownload={handleDownload}
          />
          <LayerChips
            active={activeLayers}
            onToggle={toggleLayer}
            onOpenMenu={() => setMobileMenuOpen(true)}
          />

          <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
            {/* Tengah: peta + overlay */}
            <div className="min-w-0 flex-1 p-3 md:p-4">
              <div className="relative h-full min-h-[420px] overflow-hidden rounded-[16px] border border-[#ECECEA] bg-[#F0EFEB] shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
                <PetaUtama
                  sesi={sesiDiPeta}
                  activeLayers={activeLayers}
                  onPickPoint={handlePickPoint}
                  fokus={fokus}
                />

                {showResults && petaPenuh && (
                  <button
                    type="button"
                    onClick={() => setPetaPenuh(false)}
                    className="absolute bottom-10 left-1/2 z-10 -translate-x-1/2 rounded-full bg-[#1A1A1A] px-4 py-2.5 text-[13px] font-medium text-white shadow-md hover:bg-black focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
                  >
                    Tampilkan hasil
                  </button>
                )}

                {/* Selama analisis berjalan, hanya log yang tampil di atas peta. */}
                {!showResults && sesi.log.length > 0 && (
                  <div className="absolute inset-x-4 bottom-10 z-10 sm:inset-x-5">
                    <LogTool items={sesi.log} visible />
                  </div>
                )}

                {/* Hasil di atas peta. Bagian bawahnya bergulir bila tidak muat. */}
                {showResults && !petaPenuh && (
                  <div className="@container pointer-events-none absolute inset-x-4 bottom-10 top-4 z-10 flex flex-col gap-3 sm:inset-x-5 sm:top-5 [&>*]:pointer-events-auto">
                    <div className="flex-none">
                      <StatCards sesi={sesi} visible />
                    </div>
                    <button
                      type="button"
                      onClick={() => setPetaPenuh(true)}
                      className="flex-none self-start rounded-full border border-[#DCDCD9] bg-white px-4 py-2 text-[12px] font-medium text-[#1A1A1A] shadow-[0_2px_8px_rgba(0,0,0,0.04)] hover:bg-[#F7F7F6] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
                    >
                      Lihat peta
                    </button>
                    <div className="grid min-h-0 grid-cols-1 items-start gap-3 overflow-y-auto rounded-[14px] @2xl:grid-cols-2">
                      <PanelSkor faktor={sesi.faktor} visible />
                      <div className="grid grid-cols-1 gap-3">
                        <DaftarAlternatif
                          items={sesi.alternatif}
                          visible={sesi.alternatif !== undefined}
                          onLihat={(item) => {
                            setFokus({ ...item });
                            setPetaPenuh(true);
                          }}
                          onNilai={({ lat, lon, nama }) =>
                            void handlePickPoint({ lat, lon, nama })
                          }
                        />
                        <LogTool items={sesi.log} visible />
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Panel agen kanan / bottom on mobile */}
            <div
              className={
                panelMinimized
                  ? "border-t border-[#ECECEA] lg:min-h-0 lg:border-t-0"
                  : "min-h-[320px] border-t border-[#ECECEA] lg:min-h-0 lg:border-t-0"
              }
            >
              <PanelAgen
                sesi={sesi}
                onJalankan={handleJalankan}
                onPratinjauAsumsi={handlePratinjauAsumsi}
                onSetujuiAsumsi={handleSetujuiAsumsi}
                onKirim={handleKirim}
                onBatalAksi={handleBatalAksi}
                onCobaLagi={handleCobaLagi}
                onSubmitBrief={handleSubmitBrief}
                canSubmitBrief={canSubmitBrief && !mengirimBrief}
                isWide={panelWide}
                onToggleWide={() => setPanelWide((v) => !v)}
                minimized={panelMinimized}
                onToggleMinimize={() => setPanelMinimized((v) => !v)}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Mobile menu drawer */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-[70] md:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Menu navigasi"
        >
          <button
            type="button"
            className="absolute inset-0 bg-black/20"
            aria-label="Tutup menu"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="absolute inset-y-0 left-0 flex w-[min(86vw,320px)] flex-col border-r border-[#ECECEA] bg-white shadow-[8px_0_30px_rgba(0,0,0,0.08)]">
            <div className="flex h-14 items-center justify-between border-b border-[#ECECEA] px-4">
              <div className="flex items-center gap-2">
                <span className="text-[15px] font-semibold tracking-tight text-[#1A1A1A]">
                  TitikMulai
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[#8C8C88] hover:bg-[#F7F7F6] hover:text-[#1A1A1A] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
                aria-label="Tutup menu"
              >
                <X size={18} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-3">
              <p className="px-3 pb-2 text-[11px] font-medium tracking-[0.06em] text-[#8C8C88] uppercase">
                Menu
              </p>
              <nav className="space-y-1">
                <Link
                  href="/"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-3 rounded-[10px] px-3 py-2.5 text-[14px] text-[#5C5C59] hover:bg-[#F7F7F6] hover:text-[#1A1A1A]"
                >
                  <Home size={18} aria-hidden="true" />
                  <span>Beranda</span>
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    window.history.replaceState(null, "", "/dashboard");
                    mulaiBaru();
                  }}
                  className="flex w-full items-center gap-3 rounded-[10px] bg-[#F7F7F6] px-3 py-2.5 text-left text-[14px] font-medium text-[#1A1A1A]"
                >
                  <PlusCircle size={18} aria-hidden="true" />
                  <span>Analisis baru</span>
                </button>
                <Link
                  href="/dashboard/laporan"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-3 rounded-[10px] px-3 py-2.5 text-[14px] text-[#5C5C59] hover:bg-[#F7F7F6] hover:text-[#1A1A1A]"
                >
                  <FileText size={18} aria-hidden="true" />
                  <span>Laporan</span>
                </Link>
              </nav>

              {riwayat.length > 0 && (
                <div className="mt-6 border-t border-[#ECECEA] pt-4">
                  <p className="px-3 pb-2 text-[11px] font-medium tracking-[0.06em] text-[#6B6B68] uppercase">
                    Terbaru
                  </p>
                  <ul className="space-y-1">
                    {riwayat.slice(0, 5).map((s) => (
                      <li key={s.id}>
                        <Link
                          href={`/dashboard?sesi=${s.id}`}
                          onClick={() => {
                            setMobileMenuOpen(false);
                            bukaSesi(s);
                          }}
                          className="block rounded-[10px] px-3 py-2.5 text-[#5C5C59] hover:bg-[#F7F7F6]"
                        >
                          <span className="block truncate text-[13px] text-[#1A1A1A]">
                            {s.nama}
                          </span>
                          <span className="block text-[11px] text-[#6B6B68]">
                            {waktuRelatif(s.dibuat)}
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            <div className="border-t border-[#ECECEA] p-3">
              {akun ? (
                <button
                  type="button"
                  onClick={keluarAkun}
                  className="flex w-full items-center gap-3 rounded-[10px] px-3 py-2.5 text-[14px] text-[#5C5C59] hover:bg-[#F7F7F6] hover:text-[#1A1A1A]"
                >
                  <LogOut size={18} aria-hidden="true" />
                  <span>Keluar dari akun demo</span>
                </button>
              ) : (
                <Link
                  href="/login"
                  className="flex items-center gap-3 rounded-[10px] px-3 py-2.5 text-[14px] text-[#5C5C59] hover:bg-[#F7F7F6] hover:text-[#1A1A1A]"
                >
                  <LogIn size={18} aria-hidden="true" />
                  <span>Masuk (opsional)</span>
                </Link>
              )}
            </div>
          </div>
        </div>
      )}

      <DialogTitikDitolak
        open={titikDitolak !== null}
        namaTitik={titikDitolak?.nama ?? ""}
        alasan={titikDitolak?.alasan ?? ""}
        pengganti={titikDitolak?.pengganti ?? null}
        onClose={() => setTitikDitolak(null)}
        onPindah={() => {
          const pengganti = titikDitolak?.pengganti;
          setTitikDitolak(null);
          if (pengganti) void handlePickPoint(pengganti);
        }}
      />
    </div>
  );
}
