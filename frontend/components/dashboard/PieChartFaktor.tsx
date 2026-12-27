"use client";

import { useState } from "react";
import type { FaktorSkor } from "@/lib/analisis-types";

type Props = {
  faktor: FaktorSkor[];
  skorTotal?: number;
};

const WARNA = [
  "#457CA4",
  "#F5821F",
  "#5FA87A",
  "#8B6FD6",
  "#D9A441",
  "#D96C6C",
];

function polar(cx: number, cy: number, r: number, deg: number) {
  const rad = ((deg - 90) * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

function arcPath(
  cx: number,
  cy: number,
  outer: number,
  inner: number,
  start: number,
  end: number,
) {
  const sweep = end - start;
  // Lingkaran penuh: SVG arc tidak tergambar bila titik awal = titik akhir.
  if (sweep >= 359.999) {
    const mid = start + 180;
    const o1 = polar(cx, cy, outer, start);
    const o2 = polar(cx, cy, outer, mid);
    const o3 = polar(cx, cy, outer, end - 0.01);
    const i1 = polar(cx, cy, inner, start);
    const i2 = polar(cx, cy, inner, mid);
    const i3 = polar(cx, cy, inner, end - 0.01);
    return [
      `M ${o1.x} ${o1.y}`,
      `A ${outer} ${outer} 0 1 1 ${o2.x} ${o2.y}`,
      `A ${outer} ${outer} 0 1 1 ${o3.x} ${o3.y}`,
      `L ${i3.x} ${i3.y}`,
      `A ${inner} ${inner} 0 1 0 ${i2.x} ${i2.y}`,
      `A ${inner} ${inner} 0 1 0 ${i1.x} ${i1.y}`,
      "Z",
    ].join(" ");
  }
  const large = sweep > 180 ? 1 : 0;
  const o1 = polar(cx, cy, outer, start);
  const o2 = polar(cx, cy, outer, end);
  const i1 = polar(cx, cy, inner, end);
  const i2 = polar(cx, cy, inner, start);
  return [
    `M ${o1.x} ${o1.y}`,
    `A ${outer} ${outer} 0 ${large} 1 ${o2.x} ${o2.y}`,
    `L ${i1.x} ${i1.y}`,
    `A ${inner} ${inner} 0 ${large} 0 ${i2.x} ${i2.y}`,
    "Z",
  ].join(" ");
}

const fmt1 = (n: number) => n.toFixed(1).replace(".", ",");

export function PieChartFaktor({ faktor, skorTotal }: Props) {
  const [aktif, setAktif] = useState<number | null>(null);

  const data = faktor.map((f, i) => ({
    label: f.label,
    nilai: Math.max(0, f.kontribusi),
    warna: WARNA[i % WARNA.length],
  }));
  const total = data.reduce((s, d) => s + d.nilai, 0);

  if (faktor.length === 0 || total <= 0) {
    return (
      <div className="rounded-[14px] border border-dashed border-[#DCDCD9] bg-[#FAFAF9] p-6 text-center text-[13px] text-[#5C5C59]">
        Data faktor belum tersedia
      </div>
    );
  }

  const size = 220;
  const cx = size / 2;
  const cy = size / 2;
  const outer = 96;
  const inner = 58;

  const slices = data.reduce<
    {
      label: string;
      nilai: number;
      warna: string;
      start: number;
      end: number;
      persen: number;
    }[]
  >((acc, d) => {
    const start = acc.length > 0 ? acc[acc.length - 1].end : 0;
    const sweep = (d.nilai / total) * 360;
    acc.push({
      ...d,
      start,
      end: start + sweep,
      persen: (d.nilai / total) * 100,
    });
    return acc;
  }, []);

  return (
    <div className="rounded-[14px] border border-[#ECECEA] bg-white p-4 shadow-[0_2px_8px_rgba(0,0,0,0.04)]">
      <div>
        <p className="text-[13px] font-medium text-[#1A1A1A]">
          Kontribusi tiap faktor ke skor
        </p>
        <p className="mt-0.5 text-[11px] text-[#8C8C88]">
          Berdasarkan hasil analisis lokasi ini
        </p>
      </div>

      {/* Mulai xl kartu ini berbagi baris dengan rincian Faktor, jadi terlalu sempit untuk berdampingan. */}
      <div className="mt-4 flex flex-col items-center gap-5 sm:flex-row xl:flex-col">
        <div className="flex-none">
          <svg
            width={size}
            height={size}
            viewBox={`0 0 ${size} ${size}`}
            role="img"
            aria-label="Diagram donat kontribusi tiap faktor terhadap skor lokasi"
            className="max-w-full"
          >
            {slices.map((s, i) => {
              const isAktif = aktif === i;
              const mid = (s.start + s.end) / 2;
              const offset = isAktif ? 4 : 0;
              const rad = ((mid - 90) * Math.PI) / 180;
              const dx = Math.cos(rad) * offset;
              const dy = Math.sin(rad) * offset;
              return (
                <g
                  key={s.label}
                  transform={`translate(${dx.toFixed(2)}, ${dy.toFixed(2)})`}
                  onMouseEnter={() => setAktif(i)}
                  onMouseLeave={() => setAktif(null)}
                >
                  <title>{`${s.label}: ${fmt1(s.nilai)} (${fmt1(s.persen)}%)`}</title>
                  <path
                    d={arcPath(cx, cy, outer, inner, s.start, s.end)}
                    fill={s.warna}
                    stroke="#FFFFFF"
                    strokeWidth={2}
                    tabIndex={0}
                    onFocus={() => setAktif(i)}
                    onBlur={() => setAktif(null)}
                    className="cursor-default outline-none transition-opacity"
                    style={{ opacity: aktif === null || isAktif ? 1 : 0.55 }}
                    aria-label={`${s.label}: ${fmt1(s.nilai)} poin, ${fmt1(s.persen)} persen`}
                  />
                </g>
              );
            })}
            <circle cx={cx} cy={cy} r={inner - 2} fill="#FFFFFF" />
            <text
              x={cx}
              y={cy - 2}
              textAnchor="middle"
              className="fill-[#8C8C88]"
              fontSize="10"
            >
              Skor total
            </text>
            <text
              x={cx}
              y={cy + 18}
              textAnchor="middle"
              className="fill-[#1A1A1A]"
              fontSize="20"
              fontWeight="600"
            >
              {skorTotal != null ? Math.round(skorTotal) : Math.round(total)}
            </text>
          </svg>
        </div>

        <ul
          className="w-full min-w-0 flex-1 space-y-2"
          aria-label="Legenda faktor"
        >
          {slices.map((s, i) => {
            const isAktif = aktif === i;
            return (
              <li key={s.label}>
                <button
                  type="button"
                  onMouseEnter={() => setAktif(i)}
                  onMouseLeave={() => setAktif(null)}
                  onFocus={() => setAktif(i)}
                  onBlur={() => setAktif(null)}
                  className={[
                    "flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left transition-colors",
                    isAktif ? "bg-[#F7F7F6]" : "hover:bg-[#FAFAF9]",
                  ].join(" ")}
                >
                  <span
                    className="mt-0.5 h-2.5 w-2.5 flex-none rounded-full"
                    style={{ backgroundColor: s.warna }}
                    aria-hidden="true"
                  />
                  <span className="min-w-0 flex-1 text-[12px] text-[#5C5C59]">
                    {s.label}
                  </span>
                  <span className="flex-none text-[12px] font-medium text-[#1A1A1A]">
                    {fmt1(s.nilai)}
                  </span>
                  <span className="w-12 flex-none text-right text-[11px] text-[#8C8C88]">
                    {Math.round(s.persen)}%
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
