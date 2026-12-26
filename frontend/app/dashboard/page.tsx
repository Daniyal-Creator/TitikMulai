"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { FileText, Home, LogOut, PlusCircle, X } from "lucide-react";
import { DaftarAlternatif } from "@/components/dashboard/DaftarAlternatif";
import { DialogTitikDitolak } from "@/components/dashboard/DialogTitikDitolak";
import { LayerChips } from "@/components/dashboard/LayerChips";
import { LogTool } from "@/components/dashboard/LogTool";
import { PanelAgen } from "@/components/dashboard/PanelAgen";
import { PanelSkor } from "@/components/dashboard/PanelSkor";
import { SidebarAnalisis } from "@/components/dashboard/SidebarAnalisis";
import { StatCards } from "@/components/dashboard/StatCards";
import { TopBarAnalisis } from "@/components/dashboard/TopBarAnalisis";
import {
  CONTOH_RIWAYAT_SESI,
  CONTOH_TITIK,
  alternatifMock,
  asumsiMock,
  contohTitikTidakLayak,
  createInitialSesi,
  faktorMock,
  logToolMock,
  omzetMock,
  rencanaMock,
} from "@/lib/analisis-mock";
import {
  applyBrief,
  isTitikTidakLayak,
  withHasilPesan,
} from "@/lib/analisis-machine";
import type {
  AsumsiOmzet,
  HasilOmzet,
  LayerPeta,
  RencanaAgen,
  SesiAnalisis,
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
  const [dialogTolak, setDialogTolak] = useState(false);
  const [pendingTitik, setPendingTitik] = useState<TitikKoordinat | null>(null);
  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      timersRef.current.forEach((t) => window.clearTimeout(t));
    };
  }, []);

  const clearTimers = () => {
    timersRef.current.forEach((t) => window.clearTimeout(t));
    timersRef.current = [];
  };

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

  const handlePickPoint = (titik: TitikKoordinat) => {
    if (isTitikTidakLayak(titik)) {
      setPendingTitik(titik);
      setDialogTolak(true);
      return;
    }
    setSesi((prev) => ({
      ...prev,
      titik,
      pesan:
        prev.pesan.length === 0
          ? [
              ...prev.pesan,
              {
                id: "p-titik",
                peran: "sistem",
                judul: "Titik dipilih",
                isi: `Titik dipilih: ${titik.nama ?? `${titik.lat.toFixed(4)}, ${titik.lon.toFixed(4)}`}. (Contoh data)`,
                waktu: "10:19",
              },
            ]
          : prev.pesan,
    }));
  };

  const handleSubmitBrief = (brief: string) => {
    const titik = sesi.titik ?? CONTOH_TITIK;
    if (isTitikTidakLayak(titik)) {
      setPendingTitik(titik);
      setDialogTolak(true);
      return;
    }
    clearTimers();
    setSesi((prev) => ({
      ...applyBrief(prev, brief, titik),
      rencana: rencanaMock,
    }));
  };

  const handleJalankan = (rencana: RencanaAgen) => {
    clearTimers();
    setSesi((prev) => ({
      ...prev,
      status: "menganalisis",
      rencana,
      log: [],
      pesan: [
        ...prev.pesan,
        {
          id: "p-run",
          peran: "sistem",
          judul: "Analisis dimulai",
          isi: "Rencana disetujui. Agen mulai menjalankan tool secara berurutan. (Contoh data)",
          waktu: "10:21",
        },
      ],
    }));

    // Simulasi log tool bertahap
    logToolMock.forEach((entry, index) => {
      schedule(
        () => {
          setSesi((prev) => ({
            ...prev,
            log: [...prev.log, entry],
          }));
        },
        500 + index * 550,
      );
    });

    // Setelah log selesai, tampilkan hasil
    schedule(
      () => {
        setSesi((prev) =>
          withHasilPesan({
            ...prev,
            status: "menunggu_asumsi",
            skor: 62,
            labelSkor: "Cocok",
            peringkatKota: 71,
            faktor: faktorMock,
            alternatif: alternatifMock,
            asumsi: asumsiMock,
            omzet: omzetMock,
          }),
        );
        setActiveLayers((prev) => new Set([...prev, "titik_alternatif"]));
      },
      500 + logToolMock.length * 550 + 500,
    );
  };

  const handleSetujuiAsumsi = (asumsi: AsumsiOmzet, omzet: HasilOmzet) => {
    setSesi((prev) => ({
      ...prev,
      asumsi,
      omzet,
      status: "menunggu_aksi",
      pesan: [
        ...prev.pesan,
        {
          id: "p-asumsi",
          peran: "sistem",
          judul: "Asumsi disetujui",
          isi: "Asumsi omzet dikunci (contoh). Laporan siap dibuat dan dikirim jika kamu setujui.",
          waktu: "10:22",
        },
      ],
    }));
  };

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

  const canDownload =
    sesi.status === "menunggu_aksi" ||
    sesi.status === "mengirim" ||
    sesi.status === "selesai";
  const showResults = [
    "menunggu_asumsi",
    "membuat_laporan",
    "menunggu_aksi",
    "mengirim",
    "selesai",
  ].includes(sesi.status);
  const canSubmitBrief =
    sesi.status === "belum_ada" ||
    sesi.status === "menunggu_rencana" ||
    sesi.status === "selesai" ||
    sesi.status === "gagal";

  return (
    <div className="min-h-[100dvh] bg-[#F7F7F6] text-[#1A1A1A] lg:h-[100dvh] lg:overflow-hidden">
      <div className="flex min-h-[100dvh] lg:h-full">
        <div className="hidden md:flex">
          <SidebarAnalisis
            collapsed={sidebarCollapsed}
            onToggle={() => setSidebarCollapsed((v) => !v)}
            active="dashboard"
            recent={CONTOH_RIWAYAT_SESI}
          />
        </div>

        <div className="flex min-w-0 flex-1 flex-col">
          <TopBarAnalisis
            canDownload={canDownload}
            onPickPlace={(p) =>
              handlePickPoint({ lat: p.lat, lon: p.lon, nama: p.nama })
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
                  sesi={sesi}
                  activeLayers={activeLayers}
                  onPickPoint={handlePickPoint}
                />

                {/* Stat cards overlay */}
                {showResults && (
                  <div className="pointer-events-none absolute inset-x-4 top-4 z-10 sm:inset-x-5 sm:top-5">
                    <div className="pointer-events-auto space-y-3">
                      <StatCards sesi={sesi} visible={showResults} />
                      <div className="max-w-[860px]">
                        <PanelSkor faktor={sesi.faktor} visible={showResults} />
                      </div>
                    </div>
                  </div>
                )}

                {/* Bottom cards overlay */}
                {(showResults || sesi.log.length > 0) && (
                  <div className="absolute inset-x-4 bottom-4 z-10 grid gap-3 sm:inset-x-5 sm:bottom-5 xl:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
                    <DaftarAlternatif
                      items={sesi.alternatif}
                      visible={showResults}
                    />
                    <LogTool
                      items={sesi.log}
                      visible={showResults || sesi.log.length > 0}
                    />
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
                onSetujuiAsumsi={handleSetujuiAsumsi}
                onKirim={handleKirim}
                onBatalAksi={handleBatalAksi}
                onSubmitBrief={handleSubmitBrief}
                canSubmitBrief={canSubmitBrief}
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
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex w-full items-center gap-3 rounded-[10px] bg-[#F7F7F6] px-3 py-2.5 text-left text-[14px] font-medium text-[#1A1A1A]"
                >
                  <PlusCircle size={18} aria-hidden="true" />
                  <span>Analisis Lokasi</span>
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

              <div className="mt-6 border-t border-[#ECECEA] pt-4">
                <p className="px-3 pb-2 text-[11px] font-medium tracking-[0.06em] text-[#8C8C88] uppercase">
                  Sesi terbaru
                </p>
                <ul className="space-y-1">
                  {CONTOH_RIWAYAT_SESI.map((s) => (
                    <li key={s.id}>
                      <div className="flex w-full items-center gap-3 rounded-[10px] px-3 py-2.5 text-left text-[#5C5C59]">
                        <span
                          className="h-1.5 w-1.5 flex-none rounded-full bg-[#C9C9C6]"
                          aria-hidden="true"
                        />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[13px]">
                            {s.nama}
                          </span>
                          <span className="block text-[11px] text-[#8C8C88]">
                            {s.waktu} · Contoh
                          </span>
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="border-t border-[#ECECEA] p-3">
              <Link
                href="/login"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-3 rounded-[10px] px-3 py-2.5 text-[14px] text-[#5C5C59] hover:bg-[#F7F7F6] hover:text-[#1A1A1A]"
              >
                <LogOut size={18} aria-hidden="true" />
                <span>Keluar</span>
              </Link>
            </div>
          </div>
        </div>
      )}

      <DialogTitikDitolak
        open={dialogTolak}
        namaTitik={pendingTitik?.nama ?? contohTitikTidakLayak.nama}
        alasan={contohTitikTidakLayak.alasan}
        onClose={() => setDialogTolak(false)}
        onPindah={() => {
          setDialogTolak(false);
          handlePickPoint(contohTitikTidakLayak.saran);
        }}
      />
    </div>
  );
}
