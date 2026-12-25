"use client";

import { Download, Search } from "lucide-react";
import { useState } from "react";

type Place = { nama: string; lat: number; lon: number };

const TEMPAT_CONTOH: Place[] = [
  { nama: "Jl. Pajajaran, Bogor Tengah", lat: -6.5971, lon: 106.8066 },
  { nama: "Kampus IPB Baranangsiang", lat: -6.5898, lon: 106.8061 },
  { nama: "Bogor Trade Mall", lat: -6.603, lon: 106.799 },
  { nama: "Stasiun Bogor", lat: -6.5944, lon: 106.7907 },
];

type TopBarAnalisisProps = {
  canDownload: boolean;
  onPickPlace: (place: Place) => void;
  onDownload: () => void;
};

export function TopBarAnalisis({
  canDownload,
  onPickPlace,
  onDownload,
}: TopBarAnalisisProps) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);

  const results = TEMPAT_CONTOH.filter((p) =>
    p.nama.toLowerCase().includes(query.toLowerCase()),
  ).slice(0, 4);

  return (
    <div className="flex h-14 items-center justify-between gap-4 border-b border-[#ECECEA] bg-white px-4 md:px-5">
      <div className="relative w-full max-w-[420px]">
        <label htmlFor="cari-tempat" className="sr-only">
          Cari alamat atau tempat
        </label>
        <Search
          size={16}
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#8C8C88]"
          aria-hidden="true"
        />
        <input
          id="cari-tempat"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 120)}
          placeholder="Cari alamat atau tempat..."
          className="h-10 w-full rounded-[10px] border border-[#ECECEA] bg-[#F7F7F6] pl-9 pr-3 text-[13px] text-[#1A1A1A] placeholder:text-[#8C8C88] outline-none transition focus:border-[#D8D8D5] focus:bg-white"
          autoComplete="off"
        />
        {open && query.trim() && results.length > 0 && (
          <div className="absolute left-0 top-[calc(100%+6px)] z-30 w-full rounded-[12px] border border-[#ECECEA] bg-white p-1 shadow-[0_8px_24px_rgba(0,0,0,0.06)]">
            {results.map((p) => (
              <button
                key={p.nama}
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  setQuery(p.nama);
                  setOpen(false);
                  onPickPlace(p);
                }}
                className="flex w-full items-center gap-2 rounded-[8px] px-3 py-2 text-left text-[13px] text-[#1A1A1A] hover:bg-[#F7F7F6] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
              >
                <Search
                  size={14}
                  className="text-[#8C8C88]"
                  aria-hidden="true"
                />
                <span className="truncate">{p.nama}</span>
              </button>
            ))}
            <p className="px-3 py-1.5 text-[11px] text-[#8C8C88]">
              Contoh data tempat
            </p>
          </div>
        )}
      </div>

      <button
        type="button"
        onClick={onDownload}
        disabled={!canDownload}
        className="inline-flex h-10 flex-none items-center gap-2 rounded-[10px] border border-[#ECECEA] bg-white px-4 text-[13px] font-medium text-[#1A1A1A] transition hover:bg-[#F7F7F6] disabled:cursor-not-allowed disabled:opacity-45 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
        aria-disabled={!canDownload}
        title={
          canDownload ? "Unduh laporan" : "Tersedia setelah persetujuan aksi"
        }
      >
        <Download size={15} aria-hidden="true" />
        <span className="hidden sm:inline">Unduh laporan</span>
      </button>
    </div>
  );
}
