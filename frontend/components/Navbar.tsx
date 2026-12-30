"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import { navItems } from "@/src/data/landing";

export function Navbar() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const reduce = useReducedMotion() ?? false;

  const triggerHeroSpotlight = () => {
    window.dispatchEvent(new CustomEvent("hero:activate"));
  };

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <motion.header
      className={`sticky top-0 z-50 backdrop-blur-sm transition-[background-color,box-shadow] duration-300 ${scrolled ? "bg-cream/96 shadow-[0_1px_0_rgba(1,1,1,0.06)]" : "bg-cream/90"}`}
      initial={reduce ? false : { opacity: 0, y: -12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
    >
      <div className="mx-auto flex h-20 max-w-[1320px] items-center justify-between px-5 sm:px-8">
        <Link
          href="#beranda"
          className="font-script text-[34px] leading-none text-black"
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
          <a
            href="#beranda"
            onClick={triggerHeroSpotlight}
            className="rounded-full bg-white px-6 py-2.5 text-sm font-medium text-black transition duration-200 hover:bg-cream active:scale-[0.98]"
          >
            Coba Analisis
          </a>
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

      <AnimatePresence initial={false}>
        {open && (
          <motion.nav
            id="mobile-nav"
            className="border-t border-black/10 bg-cream px-5 py-5 md:hidden overflow-hidden"
            aria-label="Navigasi mobile"
            initial={reduce ? { opacity: 1 } : { height: 0, opacity: 0 }}
            animate={reduce ? { opacity: 1 } : { height: "auto", opacity: 1 }}
            exit={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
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
                onClick={() => {
                  setOpen(false);
                  triggerHeroSpotlight();
                }}
              >
                Coba Analisis
              </a>
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </motion.header>
  );
}
