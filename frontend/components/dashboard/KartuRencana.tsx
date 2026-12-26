"use client";

import { useState } from "react";
import { Check, Pencil, Play } from "lucide-react";
import { formatAngka } from "@/lib/analisis-machine";
import type { FaktorKunci, RencanaAgen } from "@/lib/analisis-types";

type Props = {
  rencana: RencanaAgen;
  onJalankan: (rencana: RencanaAgen) => void;
};

const NAMA_FAKTOR: Record<FaktorKunci, string> = {
  aktivitas: "Pusat aktivitas",
  kompetitor: "Kompetitor sejenis",
  penduduk: "Penduduk sekitar",
  daya_beli: "Daya beli",
  akses: "Akses jalan",
  magnet: "Magnet luar kota",
};
const FAKTOR = Object.keys(NAMA_FAKTOR) as FaktorKunci[];

const NAMA_LANGKAH: Record<string, string> = {
  query_penduduk: "Hitung penduduk",
  cari_pusat_aktivitas: "Cari pusat aktivitas",
  cari_kompetitor: "Cari kompetitor",
  hitung_akses: "Ukur akses jalan",
  klasifikasi_blok: "Cek status lahan",
  hitung_skor: "Hitung skor",
  cari_titik_alternatif: "Cari titik alternatif",
};

const jumlah = (bobot: RencanaAgen["bobot"]) =>
  FAKTOR.reduce((total, f) => total + bobot[f], 0);

/** Skalakan semua bobot supaya totalnya tepat 100. */
function samakanTotal(bobot: RencanaAgen["bobot"]): RencanaAgen["bobot"] {
  const total = jumlah(bobot);
  if (total === 0) return bobot;
  const hasil = { ...bobot };
  for (const f of FAKTOR) hasil[f] = Math.round((bobot[f] * 100) / total);
  const terbesar = FAKTOR.reduce((a, b) => (hasil[b] > hasil[a] ? b : a));
  hasil[terbesar] += 100 - jumlah(hasil);
  return hasil;
}

export function KartuRencana({ rencana, onJalankan }: Props) {
  const [editing, setEditing] = useState(false);
  const [radius, setRadius] = useState(rencana.radiusAnalisisM);

  const [bobot, setBobot] = useState(rencana.bobot);

  const total = jumlah(bobot);
  const totalSah = Math.abs(total - 100) <= 0.05;
  const current: RencanaAgen = { ...rencana, bobot, radiusAnalisisM: radius };

  const batalUbah = () => {
    setBobot(rencana.bobot);
    setRadius(rencana.radiusAnalisisM);
    setEditing(false);
  };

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
          <p className="leading-5">
            {rencana.langkah.map((l) => NAMA_LANGKAH[l] ?? l).join(" → ")}
          </p>
        </div>

        {rencana.penyesuaian.length > 0 && (
          <div>
            <p className="mb-1 text-[#6B6B68]">
              Penyesuaian bobot (dari brief)
            </p>
            <ul className="space-y-1">
              {rencana.penyesuaian.map((p) => (
                <li key={p.kunci} className="flex gap-2">
                  <span className="mt-0.5 text-[#F5821F]">•</span>
                  <span>
                    <span className="font-medium text-[#1A1A1A]">
                      {NAMA_FAKTOR[p.kunci]}
                    </span>{" "}
                    {formatAngka(p.dari)}% → {formatAngka(p.ke)}%. {p.alasan}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div>
          <p className="mb-1 text-[#6B6B68]">Bobot tiap Faktor</p>
          <ul className={editing ? "space-y-2.5" : "space-y-1"}>
            {FAKTOR.map((f) => (
              <li key={f}>
                <label className="block">
                  <span className="flex justify-between gap-2">
                    <span>{NAMA_FAKTOR[f]}</span>
                    <span className="font-medium text-[#1A1A1A]">
                      {formatAngka(bobot[f])}%
                    </span>
                  </span>
                  {editing && (
                    <input
                      type="range"
                      min={0}
                      max={100}
                      step={1}
                      value={bobot[f]}
                      onChange={(e) =>
                        setBobot((prev) => ({
                          ...prev,
                          [f]: Number(e.target.value),
                        }))
                      }
                      className="mt-1 w-full accent-[#F5821F]"
                    />
                  )}
                </label>
              </li>
            ))}
          </ul>
          {editing && (
            <div
              role="status"
              className="mt-2 flex items-center justify-between gap-2"
            >
              <span className={totalSah ? "" : "text-[#B54A3C]"}>
                Total {formatAngka(total)}%{!totalSah && ", harus 100%"}
              </span>
              {!totalSah && total > 0 && (
                <button
                  type="button"
                  onClick={() => setBobot(samakanTotal)}
                  className="rounded-full border border-[#DCDCD9] px-3 py-1 font-medium text-[#1A1A1A] hover:bg-[#F7F7F6] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
                >
                  Jadikan 100%
                </button>
              )}
            </div>
          )}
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
          disabled={!totalSah}
          className="inline-flex items-center gap-2 rounded-full bg-[#F5821F] px-4 py-2.5 text-[13px] font-medium text-white transition hover:bg-[#E47518] disabled:cursor-not-allowed disabled:opacity-45 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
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
          onClick={() => (editing ? batalUbah() : setEditing(true))}
          className="inline-flex items-center gap-2 rounded-full border border-[#DCDCD9] px-4 py-2.5 text-[13px] font-medium text-[#1A1A1A] transition hover:bg-[#F7F7F6] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
        >
          <Pencil size={14} aria-hidden="true" />
          {editing ? "Batal ubah" : "Ubah"}
        </button>
      </div>
    </div>
  );
}
