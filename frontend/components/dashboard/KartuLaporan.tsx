"use client";

import { useState } from "react";
import { Copy, Download, ExternalLink } from "lucide-react";

type Props = { laporan: string };

export function KartuLaporan({ laporan }: Props) {
  const [pesan, setPesan] = useState<string | null>(null);

  const salin = async () => {
    const tautan = new URL(laporan, window.location.origin).href;
    try {
      await navigator.clipboard.writeText(tautan);
      setPesan("Tautan disalin.");
    } catch {
      setPesan(`Salin tautan ini: ${tautan}`);
    }
  };

  const tombol =
    "inline-flex items-center gap-2 rounded-full border border-[#DCDCD9] px-4 py-2.5 text-[13px] font-medium text-[#1A1A1A] transition hover:bg-[#F7F7F6] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black";

  return (
    <div className="rounded-[14px] border border-[#ECECEA] bg-white p-4 shadow-[0_2px_8px_rgba(0,0,0,0.04)]">
      <h3 className="text-[14px] font-semibold text-[#1A1A1A]">
        Laporan Lokasi siap
      </h3>
      <p className="mt-2 text-[12px] leading-5 text-[#5C5C59]">
        Berisi skor, peta, titik alternatif, omzet, dan checklist survei. Siapa
        pun yang punya tautannya bisa membuka laporan ini.
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        <a
          href={`${laporan}?unduh=1`}
          className="inline-flex items-center gap-2 rounded-full bg-[#F5821F] px-4 py-2.5 text-[13px] font-medium text-white transition hover:bg-[#E47518] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
        >
          <Download size={14} aria-hidden="true" />
          Unduh PDF
        </a>
        <a href={laporan} target="_blank" rel="noreferrer" className={tombol}>
          <ExternalLink size={14} aria-hidden="true" />
          Buka
        </a>
        <button type="button" onClick={salin} className={tombol}>
          <Copy size={14} aria-hidden="true" />
          Salin tautan
        </button>
      </div>
      {pesan && (
        <p role="status" className="mt-3 text-[12px] break-all text-[#5C5C59]">
          {pesan}
        </p>
      )}
    </div>
  );
}
