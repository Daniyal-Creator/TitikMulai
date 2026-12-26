import { Info } from "lucide-react";
import { formatAngka } from "@/lib/analisis-machine";
import type { FaktorSkor } from "@/lib/analisis-types";

type PanelSkorProps = {
  faktor?: FaktorSkor[];
  visible: boolean;
};

export function PanelSkor({ faktor, visible }: PanelSkorProps) {
  if (!visible || !faktor?.length) return null;

  return (
    <div className="w-full max-w-[420px] rounded-[14px] border border-[#ECECEA] bg-white p-4 shadow-[0_2px_8px_rgba(0,0,0,0.04)]">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-[13px] font-medium text-[#1A1A1A]">
            Rincian 6 Faktor
          </p>
          <p className="mt-0.5 text-[11px] text-[#8C8C88]">
            Nilai tiap Faktor dibanding Blok lain
          </p>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full bg-[#F7F7F6] px-2 py-1 text-[10px] text-[#8C8C88]">
          <Info size={11} aria-hidden="true" />
          Transparan
        </span>
      </div>

      <div className="mt-3 space-y-2.5">
        {faktor.map((f) => (
          <div key={f.kunci}>
            <div className="flex items-center justify-between gap-3 text-[12px]">
              <div className="flex min-w-0 items-center gap-2">
                <span className="truncate text-[#5C5C59]">{f.label}</span>
                {f.estimasi && (
                  <span className="flex-none rounded bg-[#F7F7F6] px-1.5 py-0.5 text-[10px] text-[#8C8C88]">
                    Estimasi
                  </span>
                )}
              </div>
              <span className="flex-none font-medium text-[#1A1A1A]">
                {f.persentil}
                <span className="font-normal text-[#8C8C88]">/100</span>
              </span>
            </div>
            <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-[#EFEFED]">
              <div
                className="h-full rounded-full bg-[#457CA4]"
                style={{ width: `${Math.max(0, Math.min(100, f.persentil))}%` }}
              />
            </div>
            {f.keterangan && (
              <p className="mt-1 text-[11px] leading-4 text-[#5C5C59]">
                {f.keterangan}
              </p>
            )}
            <p className="mt-0.5 text-[10px] text-[#6B6B68]">
              Bobot {formatAngka(f.bobot)}% · Sumber: {f.sumber}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
