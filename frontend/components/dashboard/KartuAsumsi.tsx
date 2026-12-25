"use client";

import { useMemo, useState } from "react";
import { Check } from "lucide-react";
import type { AsumsiOmzet, HasilOmzet } from "@/lib/analisis-types";
import { formatRupiah } from "@/lib/analisis-machine";

type Props = {
  asumsi: AsumsiOmzet;
  omzet: HasilOmzet;
  onSetujui: (asumsi: AsumsiOmzet, omzet: HasilOmzet) => void;
};

function hitungOmzet(asumsi: AsumsiOmzet, base: HasilOmzet): HasilOmzet {
  // Mock sederhana: skala omzet berdasarkan porsi siang dan belanja/orang.
  const faktor = (asumsi.porsiSiang / 0.3) * (asumsi.belanjaPerOrang / 120000);
  const clamp = (n: number) =>
    Math.max(5000000, Math.round(n / 100000) * 100000);
  const moderat = clamp(base.moderat * faktor);
  const pesimis = clamp(moderat * 0.72);
  const optimis = clamp(moderat * 1.28);
  const transaksiHari = Math.max(
    1,
    Math.round(moderat / asumsi.hargaPerTransaksi / asumsi.hariBuka),
  );
  return { pesimis, moderat, optimis, transaksiHari };
}

export function KartuAsumsi({ asumsi, omzet, onSetujui }: Props) {
  const [local, setLocal] = useState(asumsi);
  const hasil = useMemo(() => hitungOmzet(local, omzet), [local, omzet]);

  return (
    <div className="rounded-[14px] border border-[#ECECEA] bg-white p-4 shadow-[0_2px_8px_rgba(0,0,0,0.04)]">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-medium tracking-[0.06em] text-[#8C8C88] uppercase">
            Persetujuan Asumsi
          </p>
          <h3 className="mt-1 text-[14px] font-semibold text-[#1A1A1A]">
            Estimasi omzet
          </h3>
        </div>
        <span className="rounded-full bg-[#FFF3E8] px-2 py-1 text-[10px] font-medium text-[#C96A1A]">
          Cek asumsi
        </span>
      </div>

      <div className="mt-3 grid grid-cols-3 gap-2">
        {[
          { label: "Pesimis", value: hasil.pesimis },
          { label: "Moderat", value: hasil.moderat },
          { label: "Optimis", value: hasil.optimis },
        ].map((item) => (
          <div
            key={item.label}
            className="rounded-[10px] bg-[#F7F7F6] px-3 py-2"
          >
            <p className="text-[10px] text-[#8C8C88]">{item.label}</p>
            <p className="mt-1 text-[12px] font-semibold text-[#1A1A1A]">
              {formatRupiah(item.value)}
            </p>
          </div>
        ))}
      </div>
      <p className="mt-2 text-[11px] text-[#8C8C88]">
        ≈ {hasil.transaksiHari} transaksi/hari (contoh, dari skenario moderat).
      </p>

      <div className="mt-4 space-y-3 text-[12px]">
        <div className="rounded-[10px] border border-[#ECECEA] p-3">
          <p className="text-[#8C8C88]">Daya tarik bawaan (dari modal)</p>
          <p className="mt-1 font-medium text-[#1A1A1A] capitalize">
            {local.dayaTarik}
          </p>
          <p className="mt-1 text-[11px] text-[#8C8C88]">
            Contoh: modal Rp150 juta → toko sedang.
          </p>
        </div>

        <label className="block">
          <div className="flex items-center justify-between">
            <span className="text-[#5C5C59]">
              Porsi Populasi Siang jadi pembeli
            </span>
            <span className="font-medium text-[#1A1A1A]">
              {Math.round(local.porsiSiang * 100)}%
            </span>
          </div>
          <input
            type="range"
            min={10}
            max={60}
            step={5}
            value={Math.round(local.porsiSiang * 100)}
            onChange={(e) =>
              setLocal((p) => ({
                ...p,
                porsiSiang: Number(e.target.value) / 100,
              }))
            }
            className="mt-2 w-full accent-[#F5821F]"
          />
        </label>

        <label className="block">
          <div className="flex items-center justify-between">
            <span className="text-[#5C5C59]">Belanja per orang/bulan</span>
            <span className="font-medium text-[#1A1A1A]">
              {formatRupiah(local.belanjaPerOrang)}
            </span>
          </div>
          <input
            type="range"
            min={60000}
            max={240000}
            step={10000}
            value={local.belanjaPerOrang}
            onChange={(e) =>
              setLocal((p) => ({
                ...p,
                belanjaPerOrang: Number(e.target.value),
              }))
            }
            className="mt-2 w-full accent-[#F5821F]"
          />
        </label>
      </div>

      <button
        type="button"
        onClick={() => onSetujui(local, hasil)}
        className="mt-4 inline-flex items-center gap-2 rounded-full bg-[#F5821F] px-4 py-2.5 text-[13px] font-medium text-white transition hover:bg-[#E47518] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
      >
        <Check size={14} aria-hidden="true" />
        Setujui asumsi
      </button>
    </div>
  );
}
