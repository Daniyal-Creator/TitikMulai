"use client";

import { motion, useReducedMotion } from "motion/react";

const items = [
  "KOTA BOGOR",
  "6 KECAMATAN",
  "68 KELURAHAN",
  "COFFEE SHOP",
  "KEDAI MAKANAN",
  "SKOR RELATIF",
  "ANALISIS LOKASI",
];

export function Marquee() {
  const reduce = useReducedMotion() ?? false;
  const content = [...items, ...items, ...items];

  return (
    <div
      className="bg-black py-4 text-white overflow-hidden"
      aria-hidden="true"
    >
      <motion.div
        className="flex w-max items-center gap-6 whitespace-nowrap"
        animate={reduce ? undefined : { x: ["0%", "-33.333%"] }}
        transition={
          reduce
            ? undefined
            : { duration: 22, ease: "linear", repeat: Infinity }
        }
      >
        {content.map((item, i) => (
          <div key={`${item}-${i}`} className="flex items-center gap-6">
            <span className="text-[12px] tracking-[0.22em] text-white/85 sm:text-[13px]">
              {item}
            </span>
            <span className="h-1.5 w-1.5 rounded-full bg-orange" />
          </div>
        ))}
      </motion.div>
    </div>
  );
}
