import { X } from "lucide-react";
import type { Blok } from "@/lib/peta-data";
import { formatSkor } from "@/lib/analisis-machine";

const STATUS = {
  layak: { label: "Layak", cls: "bg-[#EDF7F0] text-[#2E7D4F]" },
  bersyarat: { label: "Layak bersyarat", cls: "bg-[#FFF8E7] text-[#8A6508]" },
  tidak_layak: { label: "Tidak layak", cls: "bg-[#FDECEC] text-[#B54A3C]" },
} as const;

const TERBAIK = {
  coffee_shop: "Paling cocok untuk coffee shop",
  kedai_makanan: "Paling cocok untuk kedai makanan",
  setara: "Coffee shop dan kedai makanan setara",
} as const;

type Props = { blok: Blok; onPilih: () => void; onTutup: () => void };

export function KartuBlok({ blok, onPilih, onTutup }: Props) {
  const status = STATUS[blok.status];
  const skor = [
    {
      label: "Coffee shop",
      nilai: blok.skor_coffee_shop,
      peringkat: blok.peringkat_coffee_shop,
    },
    {
      label: "Kedai makanan",
      nilai: blok.skor_kedai_makanan,
      peringkat: blok.peringkat_kedai_makanan,
    },
  ];

  return (
    <section
      aria-label={`Ringkasan Blok ${blok.kode}`}
      aria-live="polite"
      className="absolute right-3 top-24 z-20 w-[256px] rounded-[12px] border border-[#ECECEA] bg-white p-3 text-[12px] leading-5 text-[#5C5C59] shadow-[0_2px_10px_rgba(0,0,0,0.1)]"
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-[14px] font-semibold text-[#1A1A1A]">
            Blok {blok.kode}
          </p>
          <p className="text-[11px] text-[#6B6B68]">{blok.kelurahan}</p>
        </div>
        <div className="flex items-center gap-1">
          <span
            className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${status.cls}`}
          >
            {status.label}
          </span>
          <button
            type="button"
            onClick={onTutup}
            aria-label="Tutup ringkasan Blok"
            className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[#6B6B68] hover:bg-[#F7F7F6] hover:text-[#1A1A1A] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
          >
            <X size={14} aria-hidden="true" />
          </button>
        </div>
      </div>

      {blok.penyebab.length > 0 && (
        <p className="mt-2">
          Karena {blok.penyebab.join(", ")}.
          {blok.status === "bersyarat" &&
            " Cek izin dan kondisi di lapangan dulu."}
        </p>
      )}

      {blok.jenis_terbaik ? (
        <>
          <p className="mt-2 font-medium text-[#1A1A1A]">
            {TERBAIK[blok.jenis_terbaik]}
          </p>
          <dl className="mt-1 space-y-1">
            {skor.map((s) => (
              <div key={s.label} className="flex justify-between gap-2">
                <dt>{s.label}</dt>
                <dd className="text-right">
                  <span className="block font-medium text-[#1A1A1A]">
                    {s.nilai !== null && formatSkor(s.nilai)}
                  </span>
                  <span className="block text-[11px] leading-4 text-[#6B6B68]">
                    lebih cocok dari {s.peringkat}% Blok
                  </span>
                </dd>
              </div>
            ))}
          </dl>
          <button
            type="button"
            onClick={onPilih}
            className="mt-3 w-full rounded-full bg-[#F5821F] px-3 py-2 text-[12px] font-medium text-white hover:bg-[#E47518] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
          >
            Pilih titik ini
          </button>
        </>
      ) : (
        <p className="mt-2">Blok ini tidak dinilai.</p>
      )}

      <p className="mt-2 text-[11px] text-[#6B6B68]">
        Estimasi dari data peta, memakai bobot standar.
      </p>
    </section>
  );
}
