"use client";

import { Check, Menu } from "lucide-react";
import type { LayerPeta } from "@/lib/analisis-types";

const LAYERS: { key: LayerPeta; label: string }[] = [
  { key: "titik_alternatif", label: "Titik Alternatif" },
  { key: "kompetitor", label: "Kompetitor" },
  { key: "pusat_aktivitas", label: "Pusat Aktivitas" },
  { key: "status_lahan", label: "Status Lahan" },
  { key: "jenis_usaha_terbaik", label: "Jenis Usaha Terbaik" },
];

type LayerChipsProps = {
  active: Set<LayerPeta>;
  onToggle: (key: LayerPeta) => void;
  onOpenMenu?: () => void;
};

export function LayerChips({ active, onToggle, onOpenMenu }: LayerChipsProps) {
  return (
    <div className="flex items-center gap-2 overflow-x-auto border-b border-[#ECECEA] bg-white px-4 py-2.5 md:px-5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      <button
        type="button"
        onClick={onOpenMenu}
        className="mr-1 inline-flex h-8 w-8 flex-none items-center justify-center rounded-[8px] border border-[#ECECEA] text-[#5C5C59] hover:bg-[#F7F7F6] hover:text-[#1A1A1A] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black md:hidden"
        aria-label="Buka menu"
        title="Menu"
      >
        <Menu size={16} aria-hidden="true" />
      </button>
      <span className="mr-1 flex-none text-[12px] text-[#8C8C88]">
        Lapisan:
      </span>
      {LAYERS.map((layer) => {
        const isOn = active.has(layer.key);
        return (
          <button
            key={layer.key}
            type="button"
            onClick={() => onToggle(layer.key)}
            aria-pressed={isOn}
            className={[
              "inline-flex flex-none items-center gap-1.5 rounded-full border px-3 py-1.5 text-[12px] transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black",
              isOn
                ? "border-[#1A1A1A] bg-[#1A1A1A] text-white"
                : "border-[#DCDCD9] bg-white text-[#5C5C59] hover:bg-[#F7F7F6]",
            ].join(" ")}
          >
            {isOn && <Check size={12} aria-hidden="true" />}
            <span>{layer.label}</span>
          </button>
        );
      })}
    </div>
  );
}
