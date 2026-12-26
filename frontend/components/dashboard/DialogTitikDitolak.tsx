"use client";

import { AlertTriangle, X } from "lucide-react";
import { formatAngka } from "@/lib/analisis-machine";
import type { TitikPengganti } from "@/lib/api";

type Props = {
  open: boolean;
  namaTitik: string;
  alasan: string;
  pengganti: TitikPengganti | null;
  onClose: () => void;
  onPindah: () => void;
};

export function DialogTitikDitolak({
  open,
  namaTitik,
  alasan,
  pengganti,
  onClose,
  onPindah,
}: Props) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/20 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Titik tidak bisa dianalisis"
    >
      <div className="w-full max-w-md rounded-[16px] border border-[#ECECEA] bg-white p-5 shadow-[0_16px_40px_rgba(0,0,0,0.12)]">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 flex-none items-center justify-center rounded-[10px] bg-[#FFF3E8] text-[#C96A1A]">
              <AlertTriangle size={18} aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-[15px] font-semibold text-[#1A1A1A]">
                Titik tidak bisa dianalisis
              </h2>
              <p className="mt-1 text-[12px] text-[#8C8C88]">{namaTitik}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-[#8C8C88] hover:bg-[#F7F7F6] hover:text-[#1A1A1A] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
            aria-label="Tutup dialog"
          >
            <X size={16} />
          </button>
        </div>

        <p className="mt-4 text-[13px] leading-6 text-[#5C5C59]">{alasan}</p>
        <p className="mt-2 text-[12px] leading-5 text-[#8C8C88]">
          {pengganti
            ? `Titik terdekat yang bisa dinilai ada di ${pengganti.nama}, sekitar ${formatAngka(pengganti.jarak_m)} m dari sini.`
            : "Pilih titik lain di peta."}
        </p>

        <div className="mt-5 flex items-center gap-2">
          {pengganti && (
            <button
              type="button"
              onClick={onPindah}
              className="inline-flex items-center rounded-full bg-[#F5821F] px-4 py-2.5 text-[13px] font-medium text-white hover:bg-[#E47518] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
            >
              Pindah ke titik terdekat
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center rounded-full border border-[#DCDCD9] px-4 py-2.5 text-[13px] font-medium text-[#1A1A1A] hover:bg-[#F7F7F6] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
}
