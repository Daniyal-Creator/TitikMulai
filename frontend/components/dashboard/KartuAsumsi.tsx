"use client";

import { useEffect, useState } from "react";
import { Check, Lock } from "lucide-react";
import type { AsumsiOmzet, HasilOmzet } from "@/lib/analisis-types";
import { formatAngka, formatRupiah } from "@/lib/analisis-machine";

type Props = {
  asumsi: AsumsiOmzet;
  alasanDayaTarik?: string;
  omzet: HasilOmzet;
  /** Sudah disetujui, jadi hanya bisa dibaca. */
  terkunci: boolean;
  onPratinjau: (
    asumsi: AsumsiOmzet,
    signal: AbortSignal,
  ) => Promise<HasilOmzet>;
  onSetujui: (asumsi: AsumsiOmzet) => void;
};

const SKALA: { nilai: AsumsiOmzet["dayaTarik"]; label: string }[] = [
  { nilai: "kecil", label: "Kecil" },
  { nilai: "sedang", label: "Sedang" },
  { nilai: "besar", label: "Besar" },
];

type KunciAngka = Exclude<keyof AsumsiOmzet, "dayaTarik">;

export function KartuAsumsi({
  asumsi,
  alasanDayaTarik,
  omzet,
  terkunci,
  onPratinjau,
  onSetujui,
}: Props) {
  const [ubahan, setUbahan] = useState(asumsi);
  const local = terkunci ? asumsi : ubahan;
  // Dibandingkan isinya, karena data dari server selalu berupa objek baru.
  const berubah = JSON.stringify(local) !== JSON.stringify(asumsi);
  const [pratinjau, setPratinjau] = useState<{
    untuk: AsumsiOmzet;
    hasil: HasilOmzet | null;
  }>({ untuk: asumsi, hasil: omzet });

  // Omzet selalu dihitung server. Ditunda sebentar supaya geseran tidak membanjirinya.
  useEffect(() => {
    if (!berubah) return;
    const batal = new AbortController();
    const tunda = setTimeout(() => {
      onPratinjau(local, batal.signal)
        .then((hasil) => setPratinjau({ untuk: local, hasil }))
        .catch(() => {
          if (!batal.signal.aborted) {
            setPratinjau({ untuk: local, hasil: null });
          }
        });
    }, 300);
    return () => {
      clearTimeout(tunda);
      batal.abort();
    };
  }, [local, berubah, onPratinjau]);

  const menghitung = berubah && pratinjau.untuk !== local;
  const gagal = berubah && !menghitung && pratinjau.hasil === null;
  const hasil = berubah ? (pratinjau.hasil ?? omzet) : omzet;

  // Rentang geseran mengikuti asumsi awal, karena belanja tiap Jenis Usaha jauh berbeda.
  const geseran: {
    kunci: KunciAngka;
    label: string;
    min: number;
    max: number;
    step: number;
    tampil: (nilai: number) => string;
  }[] = [
    {
      kunci: "porsiSiang",
      label: "Porsi Populasi Siang jadi pembeli",
      min: 0,
      max: 1,
      step: 0.05,
      tampil: (n) => `${Math.round(n * 100)}%`,
    },
    {
      kunci: "belanjaPerOrang",
      label: "Belanja per orang per bulan",
      min: 5000,
      max: asumsi.belanjaPerOrang * 3,
      step: 1000,
      tampil: formatRupiah,
    },
    {
      kunci: "hargaPerTransaksi",
      label: "Harga rata-rata per transaksi",
      min: 5000,
      max: 100000,
      step: 1000,
      tampil: formatRupiah,
    },
  ];

  return (
    <div className="rounded-[14px] border border-[#ECECEA] bg-white p-4 shadow-[0_2px_8px_rgba(0,0,0,0.04)]">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-medium tracking-[0.06em] text-[#8C8C88] uppercase">
            Persetujuan Asumsi
          </p>
          <h3 className="mt-1 text-[14px] font-semibold text-[#1A1A1A]">
            Estimasi omzet per bulan
          </h3>
        </div>
        <span
          className={`rounded-full px-2 py-1 text-[10px] font-medium ${
            terkunci
              ? "bg-[#EDF7F0] text-[#2E7D4F]"
              : "bg-[#FFF3E8] text-[#C96A1A]"
          }`}
        >
          {terkunci ? "Disetujui" : "Cek asumsi"}
        </span>
      </div>

      <div
        aria-live="polite"
        aria-busy={menghitung}
        className={`mt-3 grid gap-2 ${menghitung ? "opacity-50" : ""}`}
      >
        {[
          { label: "Pesimis", value: hasil.pesimis },
          { label: "Moderat", value: hasil.moderat },
          { label: "Optimis", value: hasil.optimis },
        ].map((item) => (
          <div
            key={item.label}
            className="flex items-baseline justify-between gap-2 rounded-[10px] bg-[#F7F7F6] px-3 py-2"
          >
            <p className="text-[12px] text-[#6B6B68]">{item.label}</p>
            <p className="text-[13px] font-semibold text-[#1A1A1A]">
              {formatRupiah(item.value)}
            </p>
          </div>
        ))}
      </div>
      <p className="mt-2 text-[12px] leading-5 text-[#5C5C59]">
        Skenario moderat setara sekitar {formatAngka(hasil.transaksiHari)}{" "}
        transaksi per hari.
      </p>
      {gagal && (
        <p role="alert" className="mt-2 text-[12px] text-[#B54A3C]">
          Omzet belum bisa dihitung ulang. Geser lagi untuk mencoba.
        </p>
      )}

      <div className="mt-4 space-y-4 text-[12px]">
        <fieldset disabled={terkunci}>
          <legend className="text-[#5C5C59]">Skala toko</legend>
          <div className="mt-2 grid grid-cols-3 gap-2">
            {SKALA.map(({ nilai, label }) => (
              <label
                key={nilai}
                className={`relative cursor-pointer rounded-[10px] border px-2 py-2 text-center font-medium has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:disabled]:cursor-default ${
                  local.dayaTarik === nilai
                    ? "border-[#1A1A1A] bg-[#1A1A1A] text-white"
                    : "border-[#DCDCD9] text-[#5C5C59]"
                }`}
              >
                <input
                  type="radio"
                  name="skala-toko"
                  value={nilai}
                  checked={local.dayaTarik === nilai}
                  onChange={() =>
                    setUbahan((p) => ({ ...p, dayaTarik: nilai }))
                  }
                  className="sr-only"
                />
                {label}
              </label>
            ))}
          </div>
          {alasanDayaTarik && (
            <p className="mt-2 text-[11px] leading-4 text-[#6B6B68]">
              {alasanDayaTarik}
            </p>
          )}
        </fieldset>

        {geseran.map(({ kunci, label, min, max, step, tampil }) => (
          <label key={kunci} className="block">
            <span className="flex items-center justify-between gap-2">
              <span className="text-[#5C5C59]">{label}</span>
              <span className="font-medium text-[#1A1A1A]">
                {tampil(local[kunci])}
              </span>
            </span>
            {!terkunci && (
              <input
                type="range"
                min={min}
                max={max}
                step={step}
                value={local[kunci]}
                onChange={(e) =>
                  setUbahan((p) => ({ ...p, [kunci]: Number(e.target.value) }))
                }
                className="mt-2 w-full accent-[#F5821F]"
              />
            )}
          </label>
        ))}
      </div>

      <p className="mt-4 rounded-[10px] bg-[#F7F7F6] px-3 py-2 text-[11px] leading-4 text-[#5C5C59]">
        Ini perkiraan omzet, bukan laba. Belum dikurangi sewa, gaji, dan bahan.
        Belanja per orang dari BPS Kota Bogor 2025. Perhitungannya menganggap
        ada pesaing di sekitar yang belum tercatat di peta.
      </p>

      {terkunci ? (
        <p className="mt-4 inline-flex items-center gap-2 text-[12px] text-[#2E7D4F]">
          <Lock size={14} aria-hidden="true" />
          Asumsi dan omzet sudah dikunci.
        </p>
      ) : (
        <button
          type="button"
          onClick={() => onSetujui(local)}
          disabled={menghitung || gagal}
          className="mt-4 inline-flex items-center gap-2 rounded-full bg-[#F5821F] px-4 py-2.5 text-[13px] font-medium text-white transition hover:bg-[#E47518] disabled:cursor-not-allowed disabled:opacity-45 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
        >
          <Check size={14} aria-hidden="true" />
          Setujui asumsi
        </button>
      )}
    </div>
  );
}
