"use client";

import { ChevronDown, ChevronUp, MapPin } from "lucide-react";
import { useState } from "react";
import type { TitikAlternatif } from "@/lib/analisis-types";
import { formatSkor } from "@/lib/analisis-machine";

type Props = {
  items?: TitikAlternatif[];
  visible: boolean;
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

export function DaftarAlternatif({ items, visible }: Props) {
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
              3 saran di sekitar (contoh data)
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
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-[12px]">
            <thead className="bg-[#FAFAF9] text-[#8C8C88]">
              <tr>
                <th className="px-4 py-2.5 font-medium">Titik</th>
                <th className="px-4 py-2.5 font-medium">Skor</th>
                <th className="px-4 py-2.5 font-medium">Alasan</th>
                <th className="px-4 py-2.5 font-medium">Status Lahan</th>
              </tr>
            </thead>
            <tbody>
              {(items ?? []).map((item) => {
                const badge = badgeStatus(item.statusLahan);
                return (
                  <tr
                    key={item.id}
                    className="border-t border-[#F0F0EE] align-top"
                  >
                    <td className="px-4 py-3 text-[#1A1A1A]">
                      <div className="font-medium">{item.nama}</div>
                      <div className="mt-0.5 text-[11px] text-[#8C8C88]">
                        {item.lat.toFixed(4)}, {item.lon.toFixed(4)}
                      </div>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="font-medium text-[#1A1A1A]">
                        {formatSkor(item.skor)}
                      </span>
                      <span className="ml-1 text-[#8C8C88]">
                        · {item.label}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-[#5C5C59]">{item.alasan}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-full border px-2 py-1 text-[11px] font-medium ${badge.cls}`}
                      >
                        {badge.label}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
