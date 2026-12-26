"use client";

import { ChevronDown, ChevronUp, MapPin } from "lucide-react";
import { useState } from "react";
import type { TitikAlternatif } from "@/lib/analisis-types";
import { formatAngka, formatSkor } from "@/lib/analisis-machine";

type Props = {
  items?: TitikAlternatif[];
  visible: boolean;
  onLihat: (item: TitikAlternatif) => void;
  onNilai: (item: TitikAlternatif) => void;
};

function badgeStatus(status: TitikAlternatif["statusLahan"]) {
  const map = {
    layak: {
      label: "Layak",
      cls: "bg-[#EDF7F0] text-[#2E7D4F] border-[#D7EBDD]",
    },
    bersyarat: {
      label: "Layak bersyarat",
      cls: "bg-[#FFF8E7] text-[#8A6508] border-[#F2E3A8]",
    },
    tidak_layak: {
      label: "Tidak layak",
      cls: "bg-[#FDECEC] text-[#B54A3C] border-[#F2D2CF]",
    },
  } as const;
  return map[status];
}

export function DaftarAlternatif({ items, visible, onLihat, onNilai }: Props) {
  const [collapsed, setCollapsed] = useState(false);
  if (!visible) return null;

  return (
    <div className="rounded-[14px] border border-[#ECECEA] bg-white shadow-[0_2px_8px_rgba(0,0,0,0.04)]">
      <div className="flex items-center justify-between gap-3 border-b border-[#ECECEA] px-4 py-3">
        <div className="flex items-center gap-2">
          <MapPin size={15} className="text-[#F5821F]" aria-hidden="true" />
          <div>
            <p className="text-[13px] font-medium text-[#1A1A1A]">
              Titik Alternatif
            </p>
            <p className="text-[11px] text-[#8C8C88]">
              {items?.length
                ? "Skor lebih tinggi di sekitar titikmu"
                : "Tidak ada yang lebih tinggi di sekitar"}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setCollapsed((v) => !v)}
          className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[12px] text-[#8C8C88] hover:bg-[#F7F7F6] hover:text-[#1A1A1A] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
          aria-expanded={!collapsed}
        >
          {collapsed ? "Buka" : "Ciutkan"}
          {collapsed ? <ChevronDown size={14} /> : <ChevronUp size={14} />}
        </button>
      </div>

      {!collapsed && (
        <div>
          {!items?.length ? (
            <p className="px-4 py-3 text-[12px] leading-5 text-[#5C5C59]">
              Titik kamu sudah yang terbaik di radius ini.
            </p>
          ) : (
            <ol className="divide-y divide-[#F0F0EE]">
              {items.map((item, i) => {
                const badge = badgeStatus(item.statusLahan);
                return (
                  <li key={item.id} className="px-4 py-3 text-[12px]">
                    <div className="flex items-start justify-between gap-3">
                      <p className="min-w-0 font-medium text-[#1A1A1A]">
                        <span className="mr-1.5 inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#457CA4] text-[11px] text-white">
                          {i + 1}
                        </span>
                        {item.nama}
                      </p>
                      <p className="flex-none whitespace-nowrap">
                        <span className="font-medium text-[#1A1A1A]">
                          {formatSkor(item.skor)}
                        </span>
                        <span className="text-[#6B6B68]"> · {item.label}</span>
                      </p>
                    </div>
                    <p className="mt-1 leading-5 text-[#5C5C59]">
                      {item.alasan}
                    </p>
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex rounded-full border px-2 py-0.5 text-[11px] font-medium ${badge.cls}`}
                      >
                        {badge.label}
                      </span>
                      <span className="text-[11px] text-[#6B6B68]">
                        {formatAngka(item.jarakM)} m dari titikmu
                      </span>
                      <span className="ml-auto flex gap-2">
                        <button
                          type="button"
                          onClick={() => onLihat(item)}
                          className="rounded-full border border-[#DCDCD9] px-3 py-1 font-medium text-[#1A1A1A] hover:bg-[#F7F7F6] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
                        >
                          Lihat di peta
                        </button>
                        <button
                          type="button"
                          onClick={() => onNilai(item)}
                          className="rounded-full border border-[#DCDCD9] px-3 py-1 font-medium text-[#1A1A1A] hover:bg-[#F7F7F6] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
                        >
                          Pilih titik ini
                        </button>
                      </span>
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
        </div>
      )}
    </div>
  );
}
