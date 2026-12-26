"use client";

import { useState } from "react";
import { Check, Pencil, Play } from "lucide-react";
import type { RencanaAgen } from "@/lib/analisis-types";

type Props = {
  rencana: RencanaAgen;
  onJalankan: (rencana: RencanaAgen) => void;
};

export function KartuRencana({ rencana, onJalankan }: Props) {
  const [editing, setEditing] = useState(false);
  const [radius, setRadius] = useState(rencana.radiusAnalisisM);

  const current: RencanaAgen = { ...rencana, radiusAnalisisM: radius };

  return (
    <div className="rounded-[14px] border border-[#ECECEA] bg-white p-4 shadow-[0_2px_8px_rgba(0,0,0,0.04)]">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-medium tracking-[0.06em] text-[#8C8C88] uppercase">
            Persetujuan Rencana
          </p>
          <h3 className="mt-1 text-[14px] font-semibold text-[#1A1A1A]">
            Rencana analisis
          </h3>
        </div>
        <span className="rounded-full bg-[#FFF3E8] px-2 py-1 text-[10px] font-medium text-[#C96A1A]">
          Menunggu keputusan
        </span>
      </div>

      <div className="mt-3 space-y-3 text-[12px] text-[#5C5C59]">
        <div>
          <p className="mb-1 text-[#8C8C88]">Langkah</p>
          <p className="leading-5">{rencana.langkah.join(" → ")}</p>
        </div>

        <div>
          <p className="mb-1 text-[#8C8C88]">Penyesuaian bobot (dari brief)</p>
          <ul className="space-y-1">
            {rencana.penyesuaian.map((p) => (
              <li key={p.kunci} className="flex gap-2">
                <span className="mt-0.5 text-[#F5821F]">•</span>
                <span>
                  <span className="font-medium text-[#1A1A1A]">{p.kunci}</span>{" "}
                  {p.dari}% → {p.ke}% — {p.alasan}
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <p className="mb-1 text-[#8C8C88]">Radius analisis</p>
          {editing ? (
            <label className="flex items-center gap-3">
              <span className="sr-only">Radius analisis (meter)</span>
              <input
                type="range"
                min={500}
                max={2000}
                step={500}
                value={radius}
                onChange={(e) => setRadius(Number(e.target.value))}
                className="w-full accent-[#F5821F]"
              />
              <span className="w-16 text-right font-medium text-[#1A1A1A]">
                {radius} m
              </span>
            </label>
          ) : (
            <p className="font-medium text-[#1A1A1A]">{radius} m</p>
          )}
        </div>

        <p className="rounded-[10px] bg-[#F7F7F6] px-3 py-2 leading-5 text-[#6B6B68]">
          {rencana.catatan}
        </p>
      </div>

      <div className="mt-4 flex items-center gap-2">
        <button
          type="button"
          onClick={() => onJalankan(current)}
          className="inline-flex items-center gap-2 rounded-full bg-[#F5821F] px-4 py-2.5 text-[13px] font-medium text-white transition hover:bg-[#E47518] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
        >
          {editing ? (
            <Check size={14} aria-hidden="true" />
          ) : (
            <Play size={14} aria-hidden="true" />
          )}
          {editing ? "Simpan & Jalankan" : "Jalankan"}
        </button>
        <button
          type="button"
          onClick={() => setEditing((v) => !v)}
          className="inline-flex items-center gap-2 rounded-full border border-[#DCDCD9] px-4 py-2.5 text-[13px] font-medium text-[#1A1A1A] transition hover:bg-[#F7F7F6] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
        >
          <Pencil size={14} aria-hidden="true" />
          {editing ? "Batal ubah" : "Ubah"}
        </button>
      </div>
    </div>
  );
}
