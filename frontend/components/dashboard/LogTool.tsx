"use client";

import { ChevronDown, ChevronUp, Terminal } from "lucide-react";
import { useState } from "react";
import type { LogToolEntry } from "@/lib/analisis-types";

type Props = {
  items: LogToolEntry[];
  visible: boolean;
  /** Lebih pendek, supaya hasil analisis tetap terlihat. */
  ringkas?: boolean;
};

function statusLabel(status: LogToolEntry["status"]) {
  if (status === "mulai")
    return {
      text: "Mulai",
      cls: "text-[#8A6508] bg-[#FFF8E7] border-[#F2E3A8]",
    };
  if (status === "gagal")
    return {
      text: "Gagal",
      cls: "text-[#B54A3C] bg-[#FDECEC] border-[#F2D2CF]",
    };
  return {
    text: "Selesai",
    cls: "text-[#2E7D4F] bg-[#EDF7F0] border-[#D7EBDD]",
  };
}

export function LogTool({ items, visible, ringkas }: Props) {
  const [collapsed, setCollapsed] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  if (!visible) return null;

  return (
    <div className="rounded-[14px] border border-[#ECECEA] bg-white shadow-[0_2px_8px_rgba(0,0,0,0.04)]">
      <div className="flex items-center justify-between gap-3 border-b border-[#ECECEA] px-4 py-3">
        <div className="flex items-center gap-2">
          <Terminal size={15} className="text-[#8C8C88]" aria-hidden="true" />
          <div>
            <p className="text-[13px] font-medium text-[#1A1A1A]">Log Tool</p>
            <p className="text-[11px] text-[#8C8C88]">
              Setiap langkah agen dan hasilnya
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
        <div
          className={`overflow-auto ${ringkas ? "max-h-[112px]" : "max-h-[260px]"}`}
        >
          {items.length === 0 ? (
            <p className="px-4 py-4 text-[12px] text-[#8C8C88]">
              Belum ada log. Jalankan analisis untuk melihat langkah tool.
            </p>
          ) : (
            <ul className="divide-y divide-[#F0F0EE]">
              {items.map((item) => {
                const isOpen = openId === item.id;
                const s = statusLabel(item.status);
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => setOpenId(isOpen ? null : item.id)}
                      className="flex w-full items-start gap-3 px-4 py-3 text-left hover:bg-[#FAFAF9] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-black"
                      aria-expanded={isOpen}
                    >
                      <span
                        className={`mt-0.5 inline-flex rounded border px-1.5 py-0.5 text-[10px] font-medium ${s.cls}`}
                      >
                        {s.text}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[12px] text-[#1A1A1A]">
                            {item.tool}
                          </span>
                          {item.durasiMs != null && (
                            <span className="text-[11px] text-[#8C8C88]">
                              {item.durasiMs} ms
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 truncate text-[12px] text-[#5C5C59]">
                          {item.ringkas}
                        </p>
                      </div>
                      <span className="mt-0.5 text-[11px] text-[#8C8C88]">
                        {item.waktu}
                      </span>
                    </button>
                    {isOpen && (
                      <div className="border-t border-[#F0F0EE] bg-[#FAFAF9] px-4 py-3 text-[11px] text-[#5C5C59]">
                        <p>
                          <span className="text-[#8C8C88]">Tool:</span>{" "}
                          {item.tool}
                        </p>
                        <p className="mt-1">
                          <span className="text-[#8C8C88]">Status:</span>{" "}
                          {s.text}
                        </p>
                        {item.masukan && (
                          <p className="mt-1">
                            <span className="text-[#8C8C88]">Masukan:</span>{" "}
                            <code className="rounded bg-white px-1 py-0.5 font-mono text-[10px]">
                              {JSON.stringify(item.masukan)}
                            </code>
                          </p>
                        )}
                        <p className="mt-1">
                          <span className="text-[#8C8C88]">Ringkas:</span>{" "}
                          {item.ringkas}
                        </p>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
