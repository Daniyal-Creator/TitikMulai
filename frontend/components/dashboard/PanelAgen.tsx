"use client";

import { useEffect, useRef, useState } from "react";
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Maximize2,
  Minimize2,
  MessageSquare,
} from "lucide-react";
import type {
  AsumsiOmzet,
  HasilOmzet,
  RencanaAgen,
  SesiAnalisis,
} from "@/lib/analisis-types";
import { labelStatus, statusTone } from "@/lib/analisis-machine";
import { CONTOH_BRIEF } from "@/lib/analisis-mock";
import type { PratinjauPesan } from "@/lib/api";
import { FormBrief } from "./FormBrief";
import { KartuAksi } from "./KartuAksi";
import { KartuAsumsi } from "./KartuAsumsi";
import { KartuLaporan } from "./KartuLaporan";
import { KartuRencana } from "./KartuRencana";

type Props = {
  sesi: SesiAnalisis;
  onJalankan: (rencana: RencanaAgen) => void;
  onPratinjauAsumsi: (
    asumsi: AsumsiOmzet,
    signal: AbortSignal,
  ) => Promise<HasilOmzet>;
  onSetujuiAsumsi: (asumsi: AsumsiOmzet) => void;
  onPratinjauPesan: (penerima: {
    nama: string;
    nomor: string;
  }) => Promise<PratinjauPesan>;
  onKirimLaporan: (pratinjauId: string) => Promise<void>;
  onBatalKirim: () => Promise<void>;
  onCobaLagi: () => void;
  onSubmitBrief: (brief: string) => Promise<boolean>;
  canSubmitBrief: boolean;
  membacaBrief: boolean;
  isWide: boolean;
  onToggleWide: () => void;
  minimized: boolean;
  onToggleMinimize: () => void;
};

function statusBadge(status: SesiAnalisis["status"]) {
  const tone = statusTone(status);
  const cls =
    tone === "selesai"
      ? "bg-[#EDF7F0] text-[#2E7D4F] border-[#D7EBDD]"
      : tone === "siap"
        ? "bg-[#FFF3E8] text-[#C96A1A] border-[#F6DCC5]"
        : tone === "gagal"
          ? "bg-[#FDECEC] text-[#B54A3C] border-[#F2D2CF]"
          : tone === "proses"
            ? "bg-[#EEF5FA] text-[#457CA4] border-[#D7E6F1]"
            : "bg-[#F7F7F6] text-[#6B6B68] border-[#ECECEA]";
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-1 text-[10px] font-medium ${cls}`}
    >
      <span
        className="h-1.5 w-1.5 rounded-full bg-current"
        aria-hidden="true"
      />
      {labelStatus(status)}
    </span>
  );
}

export function PanelAgen({
  sesi,
  onJalankan,
  onPratinjauAsumsi,
  onSetujuiAsumsi,
  onPratinjauPesan,
  onKirimLaporan,
  onBatalKirim,
  onCobaLagi,
  onSubmitBrief,
  canSubmitBrief,
  membacaBrief,
  isWide,
  onToggleWide,
  minimized,
  onToggleMinimize,
}: Props) {
  const [expanded, setExpanded] = useState(false);
  const daftarPesanRef = useRef<HTMLDivElement>(null);
  const pesanTerakhir = sesi.pesan.at(-1)?.id;
  useEffect(() => {
    const daftar = daftarPesanRef.current;
    const pesan = daftar?.querySelector(`[data-pesan="${pesanTerakhir}"]`);
    const wadah = daftar?.parentElement;
    if (!pesan || !wadah) return;
    // Pesan terbaru ditaruh di atas, supaya kartu keputusan di bawahnya ikut terlihat.
    // Hanya panelnya yang digulir, bukan seluruh halaman.
    wadah.scrollTop +=
      pesan.getBoundingClientRect().top -
      wadah.getBoundingClientRect().top -
      12;
  }, [pesanTerakhir]);

  if (minimized) {
    return (
      <aside
        className="flex min-h-0 flex-col border-t border-[#ECECEA] bg-white lg:h-full lg:w-[56px] lg:border-l lg:border-t-0"
        aria-label="Panel agen (diciutkan)"
      >
        <div className="flex h-14 items-center justify-between gap-3 border-b border-[#ECECEA] bg-white px-4 lg:h-14 lg:justify-center lg:border-b lg:px-0">
          <div className="flex min-w-0 items-center gap-3 lg:hidden">
            <div className="flex h-9 w-9 flex-none items-center justify-center rounded-[10px] bg-[#FFF3E8] text-[#C96A1A]">
              <MessageSquare size={16} aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="text-[13px] font-medium text-[#1A1A1A]">
                Panel agen
              </p>
              <p className="truncate text-[11px] text-[#8C8C88]">
                {labelStatus(sesi.status)} · Ketuk untuk buka
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onToggleMinimize}
            className="inline-flex h-9 items-center gap-2 rounded-full border border-[#ECECEA] bg-white px-3 text-[12px] font-medium text-[#1A1A1A] hover:bg-[#F7F7F6] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black lg:h-9 lg:w-9 lg:justify-center lg:px-0"
            aria-label="Buka panel agen"
            title="Buka panel agen"
          >
            <span className="lg:hidden">Buka</span>
            <ChevronUp size={16} className="lg:hidden" />
            <ChevronLeft size={18} className="hidden lg:block" />
          </button>
        </div>
        <div className="hidden flex-1 flex-col items-center gap-3 py-4 lg:flex">
          <div className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-[#F7F7F6] text-[#5C5C59]">
            <MessageSquare size={16} aria-hidden="true" />
          </div>
          <span
            className="select-none text-[11px] font-medium tracking-[0.08em] text-[#8C8C88]"
            style={{ writingMode: "vertical-rl", transform: "rotate(180deg)" }}
          >
            Panel agen
          </span>
          <span
            className="mt-1 h-2 w-2 rounded-full bg-[#C96A1A]"
            aria-label="Status aktif"
          />
        </div>
      </aside>
    );
  }

  return (
    <aside
      className={[
        "flex h-full min-h-0 flex-col border-l border-[#ECECEA] bg-white transition-[width] duration-200",
        isWide ? "w-full lg:w-[440px]" : "w-full lg:w-[360px]",
      ].join(" ")}
      aria-label="Panel agen"
    >
      <div className="flex h-14 items-center justify-between gap-3 border-b border-[#ECECEA] px-4">
        <div className="min-w-0">
          <p className="truncate text-[14px] font-semibold text-[#1A1A1A]">
            {sesi.nama}
          </p>
          <div className="mt-1">{statusBadge(sesi.status)}</div>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onToggleWide}
            className="hidden h-8 w-8 items-center justify-center rounded-lg text-[#8C8C88] hover:bg-[#F7F7F6] hover:text-[#1A1A1A] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black lg:inline-flex"
            aria-label={isWide ? "Perkecil panel" : "Perlebar panel"}
            title={isWide ? "Perkecil panel" : "Perlebar panel"}
          >
            {isWide ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
          </button>
          <button
            type="button"
            onClick={onToggleMinimize}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#8C8C88] hover:bg-[#F7F7F6] hover:text-[#1A1A1A] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
            aria-label="Sembunyikan panel agen"
            title="Sembunyikan panel agen"
          >
            <ChevronRight size={16} className="hidden lg:block" />
            <ChevronDown size={16} className="lg:hidden" />
          </button>
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-5">
        {sesi.pesan.length === 0 && sesi.status === "belum_ada" && (
          <div className="rounded-[14px] border border-dashed border-[#DCDCD9] bg-[#FAFAF9] p-4">
            <p className="text-[13px] font-medium text-[#1A1A1A]">
              Mulai analisis
            </p>
            <p className="mt-2 text-[12px] leading-6 text-[#5C5C59]">
              Pilih titik di peta, lalu kirim brief usaha. Agen akan menyusun
              rencana dan menunggu persetujuanmu sebelum analisis berjalan.
            </p>
            <p className="mt-2 text-[11px] text-[#8C8C88]">
              Semua fitur bisa dipakai tanpa masuk.
            </p>
          </div>
        )}

        <div ref={daftarPesanRef} className="space-y-4">
          {sesi.pesan.map((pesan) => {
            if (pesan.peran === "pengguna") {
              const long = pesan.isi.length > 90;
              const text =
                !expanded && long ? `${pesan.isi.slice(0, 90)}...` : pesan.isi;
              return (
                <div
                  key={pesan.id}
                  data-pesan={pesan.id}
                  className="flex justify-end"
                >
                  <div className="max-w-[88%] rounded-[16px] rounded-br-[6px] bg-[#F7F7F6] px-4 py-3">
                    <p className="text-[13px] leading-6 text-[#1A1A1A]">
                      {text}
                    </p>
                    {long && (
                      <button
                        type="button"
                        onClick={() => setExpanded((v) => !v)}
                        className="mt-1 text-[11px] font-medium text-[#8C8C88] underline decoration-[#D0D0CD] underline-offset-2 hover:text-[#1A1A1A]"
                      >
                        {expanded ? "Sembunyikan" : "Selengkapnya"}
                      </button>
                    )}
                    <p className="mt-2 text-[10px] text-[#8C8C88]">
                      {pesan.waktu}
                    </p>
                  </div>
                </div>
              );
            }

            return (
              <div
                key={pesan.id}
                data-pesan={pesan.id}
                className="border-t border-[#ECECEA] pt-4"
              >
                <p className="text-[10px] font-medium tracking-[0.06em] text-[#8C8C88] uppercase">
                  {pesan.judul ?? "Agen"}
                </p>
                <p className="mt-2 text-[13px] leading-6 text-[#5C5C59]">
                  {pesan.isi}
                </p>
                <p className="mt-2 text-[10px] text-[#8C8C88]">{pesan.waktu}</p>
              </div>
            );
          })}

          {membacaBrief && (
            <p
              role="status"
              className="rounded-[14px] border border-[#D7E6F1] bg-[#F7FAFC] px-4 py-3 text-[13px] text-[#1A1A1A]"
            >
              Agen sedang membaca brief...
            </p>
          )}

          {sesi.status === "menunggu_rencana" && sesi.rencana && (
            <KartuRencana
              key={sesi.id}
              rencana={sesi.rencana}
              onJalankan={onJalankan}
            />
          )}

          {sesi.status === "menyusun_rencana" && (
            <p
              role="status"
              className="rounded-[14px] border border-[#D7E6F1] bg-[#F7FAFC] px-4 py-3 text-[13px] text-[#1A1A1A]"
            >
              Agen sedang menyusun rencana...
            </p>
          )}

          {sesi.status === "gagal" && (
            <div
              role="alert"
              className="rounded-[14px] border border-[#F2D2CF] bg-[#FDECEC] px-4 py-3"
            >
              <p className="text-[13px] font-medium text-[#1A1A1A]">
                {sesi.omzet ? "Laporan gagal dibuat" : "Analisis terhenti"}
              </p>
              <p className="mt-1 text-[12px] leading-5 text-[#5C5C59]">
                {sesi.omzet
                  ? "Skor dan omzetmu tetap tersimpan. Laporannya bisa dibuat ulang tanpa mengulang analisis."
                  : "Ada langkah yang gagal. Langkah yang sudah selesai tetap tersimpan."}
              </p>
              <button
                type="button"
                onClick={onCobaLagi}
                className="mt-3 rounded-full bg-[#F5821F] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#E47518] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
              >
                {sesi.omzet ? "Buat ulang laporan" : "Coba lagi"}
              </button>
            </div>
          )}

          {sesi.status === "menganalisis" && (
            <div className="rounded-[14px] border border-[#D7E6F1] bg-[#F7FAFC] px-4 py-3">
              <p className="text-[13px] font-medium text-[#1A1A1A]">
                Analisis sedang berjalan
              </p>
              <p className="mt-1 text-[12px] leading-5 text-[#5C5C59]">
                Agen memanggil tool sesuai rencana. Lihat log di area peta.
              </p>
            </div>
          )}

          {sesi.laporan && <KartuLaporan laporan={sesi.laporan} />}

          {sesi.laporan &&
            (sesi.status === "menunggu_aksi" || sesi.status === "mengirim") && (
              <KartuAksi
                key={`${sesi.id}-aksi`}
                mengirim={sesi.status === "mengirim"}
                kiriman={sesi.kiriman}
                onPratinjau={onPratinjauPesan}
                onKirim={onKirimLaporan}
                onBatal={onBatalKirim}
              />
            )}

          {sesi.status !== "menganalisis" && sesi.asumsi && sesi.omzet && (
            <KartuAsumsi
              key={`${sesi.id}-${sesi.status === "menunggu_asumsi"}`}
              asumsi={sesi.asumsi}
              alasanDayaTarik={sesi.alasanDayaTarik}
              omzet={sesi.omzet}
              terkunci={sesi.status !== "menunggu_asumsi"}
              onPratinjau={onPratinjauAsumsi}
              onSetujui={onSetujuiAsumsi}
            />
          )}

          {sesi.status === "membuat_laporan" && (
            <p
              role="status"
              className="rounded-[14px] border border-[#D7E6F1] bg-[#F7FAFC] px-4 py-3 text-[13px] text-[#1A1A1A]"
            >
              Agen sedang membuat Laporan Lokasi...
            </p>
          )}
        </div>
      </div>

      <FormBrief
        onSubmit={onSubmitBrief}
        disabled={!canSubmitBrief}
        contoh={CONTOH_BRIEF}
      />
    </aside>
  );
}
