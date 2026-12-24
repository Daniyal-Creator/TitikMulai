"use client";

import { useState } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { navItems } from "@/src/data/landing";

export function Navbar() {
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 bg-cream/95 backdrop-blur-sm">
      <div className="mx-auto flex h-20 max-w-[1320px] items-center justify-between px-5 sm:px-8">
        <Link
          href="#beranda"
          className="font-serif text-[28px] tracking-tight text-black"
        >
          TitikMulai
        </Link>

        <nav
          className="hidden items-center gap-10 md:flex"
          aria-label="Navigasi utama"
        >
          {navItems.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="text-[15px] text-black/80 transition-colors hover:text-black"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="hidden md:flex">
          <div className="flex items-center rounded-full bg-black p-1.5 pl-5">
            <span className="mr-4 text-sm text-white/70">Kota Bogor</span>
            <a
              href="#beranda"
              className="rounded-full bg-white px-6 py-2.5 text-sm font-medium text-black transition hover:bg-cream"
            >
              Coba Analisis
            </a>
          </div>
        </div>

        <button
          type="button"
          className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-black/15 md:hidden"
          aria-label={open ? "Tutup menu" : "Buka menu"}
          aria-expanded={open}
          aria-controls="mobile-nav"
          onClick={() => setOpen((v) => !v)}
        >
          {open ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>

      {open && (
        <nav
          id="mobile-nav"
          className="border-t border-black/10 bg-cream px-5 py-5 md:hidden"
          aria-label="Navigasi mobile"
        >
          <div className="flex flex-col gap-4">
            {navItems.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="text-base text-black/80"
                onClick={() => setOpen(false)}
              >
                {item.label}
              </a>
            ))}
            <a
              href="#beranda"
              className="mt-2 inline-flex items-center justify-center rounded-full bg-black px-6 py-3 text-sm font-medium text-white"
              onClick={() => setOpen(false)}
            >
              Coba Analisis
            </a>
          </div>
        </nav>
      )}
    </header>
  );
}
