"use client";

import { Download, Search } from "lucide-react";
import { useEffect, useState } from "react";
import { cariTempat, type Tempat } from "@/lib/api";

type TopBarAnalisisProps = {
  /** Jalur PDF, bila laporannya sudah dibuat. */
  laporan?: string;
  onPickPlace: (place: Tempat) => void;
};

export function TopBarAnalisis({ laporan, onPickPlace }: TopBarAnalisisProps) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);

  const [hasil, setHasil] = useState<{ q: string; tempat: Tempat[] }>();

  const q = query.trim();
  useEffect(() => {
    if (!open || q.length < 2) return;
    const batal = new AbortController();
    const tunda = setTimeout(() => {
      cariTempat(q, batal.signal)
        .then((tempat) => setHasil({ q, tempat }))
        .catch(() => {
          if (!batal.signal.aborted) setHasil({ q, tempat: [] });
        });
    }, 250);
    return () => {
      clearTimeout(tunda);
      batal.abort();
    };
  }, [q, open]);
  const results = hasil?.tempat ?? [];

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
        {open && q.length >= 2 && hasil && (
          <div className="absolute left-0 top-[calc(100%+6px)] z-30 w-full rounded-[12px] border border-[#ECECEA] bg-white p-1 shadow-[0_8px_24px_rgba(0,0,0,0.06)]">
            {results.map((p) => (
              <button
                key={`${p.nama}-${p.lat}-${p.lon}`}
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
                <span className="truncate">
                  {p.nama}
                  <span className="text-[#6B6B68]">, {p.wilayah}</span>
                </span>
              </button>
            ))}
            {results.length === 0 && hasil.q === q && (
              <p className="px-3 py-2 text-[12px] text-[#6B6B68]">
                Tempat tidak ditemukan. Coba nama jalan atau klik langsung di
                peta.
              </p>
            )}
          </div>
        )}
      </div>

      <a
        href={laporan && `${laporan}?unduh=1`}
        aria-disabled={!laporan}
        role={laporan ? undefined : "link"}
        className={`inline-flex h-10 flex-none items-center gap-2 rounded-[10px] border border-[#ECECEA] bg-white px-4 text-[13px] font-medium text-[#1A1A1A] transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black ${
          laporan ? "hover:bg-[#F7F7F6]" : "cursor-not-allowed opacity-45"
        }`}
        title={laporan ? "Unduh laporan" : "Tersedia setelah asumsi disetujui"}
      >
        <Download size={15} aria-hidden="true" />
        <span className="hidden sm:inline">Unduh laporan</span>
        <span className="sr-only sm:hidden">Unduh laporan</span>
      </a>
    </div>
  );
}
