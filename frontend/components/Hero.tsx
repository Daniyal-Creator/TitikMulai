"use client";

import Image from "next/image";
import Link from "next/link";
import IconImage from "/public/logo.png";
import { useEffect, useRef, useState } from "react";
import {
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from "motion/react";
import { heroContent } from "@/src/data/landing";

const scatterCards = [
  {
    id: "tl",
    src: "/heroImages/carwashImage.jpg",
    alt: "Contoh usaha car wash",
    className:
      "left-[-2%] top-[8%] h-[150px] w-[120px] sm:h-[190px] sm:w-[150px] lg:left-[1%] lg:top-[10%]",
    start: { x: -70, y: -40, rotate: -10 },
    end: { x: 0, y: 0, rotate: -4 },
  },
  {
    id: "tr",
    src: "/heroImages/coffeShopImage.jpg",
    alt: "Contoh usaha coffee shop",
    className:
      "right-[-2%] top-[10%] h-[140px] w-[120px] sm:h-[180px] sm:w-[150px] lg:right-[1%] lg:top-[8%]",
    start: { x: 70, y: -35, rotate: 10 },
    end: { x: 0, y: 0, rotate: 4 },
  },
  {
    id: "bl",
    src: "/heroImages/minimartImage.jpg",
    alt: "Contoh usaha minimarket",
    className:
      "bottom-[10%] left-[-1%] h-[130px] w-[120px] sm:h-[170px] sm:w-[150px] lg:bottom-[12%] lg:left-[2%]",
    start: { x: -65, y: 55, rotate: -8 },
    end: { x: 0, y: 0, rotate: -3 },
  },
  {
    id: "br",
    src: "/heroImages/umkmImage.jpg",
    alt: "Contoh usaha UMKM",
    className:
      "bottom-[8%] right-[-1%] h-[130px] w-[150px] sm:h-[170px] sm:w-[190px] lg:bottom-[10%] lg:right-[2%]",
    start: { x: 65, y: 60, rotate: 8 },
    end: { x: 0, y: 0, rotate: 3 },
  },
];

function ScatterCard({
  card,
  progress,
  reduce,
}: {
  card: (typeof scatterCards)[number];
  progress: ReturnType<typeof useScroll>["scrollYProgress"];
  reduce: boolean;
}) {
  const x = useTransform(
    progress,
    [0, 0.45],
    [reduce ? 0 : card.start.x, card.end.x],
  );
  const y = useTransform(
    progress,
    [0, 0.45],
    [reduce ? 0 : card.start.y, card.end.y],
  );
  const rotate = useTransform(
    progress,
    [0, 0.45],
    [reduce ? 0 : card.start.rotate, card.end.rotate],
  );
  const scale = useTransform(progress, [0, 0.45], [reduce ? 1 : 0.96, 1]);

  return (
    <motion.div
      style={{ x, y, rotate, scale }}
      className={`pointer-events-none absolute z-20 hidden overflow-hidden rounded-[16px] border-4 border-white bg-white shadow-[0_10px_30px_rgba(0,0,0,0.10)] md:block ${card.className}`}
      aria-hidden="true"
    >
      <Image
        src={card.src}
        alt={card.alt}
        fill
        className="object-cover"
        sizes="200px"
      />
    </motion.div>
  );
}

function Badge() {
  const text = heroContent.badge.repeat(2);
  return (
    <div className="absolute left-1/2 top-0 z-30 -translate-x-1/2">
      <div className="relative flex h-28 w-28 items-center justify-center rounded-full bg-white shadow-sm sm:h-32 sm:w-32">
        <svg
          viewBox="0 0 200 200"
          className="absolute inset-0 h-full w-full animate-[spin_18s_linear_infinite] motion-reduce:animate-none"
        >
          <defs>
            <path
              id="badgeCircle"
              d="M 100, 100 m -75, 0 a 75,75 0 1,1 150,0 a 75,75 0 1,1 -150,0"
            />
          </defs>
          <text fontSize="22" letterSpacing="6" fill="#010101">
            {/* <textPath href="#badgeCircle">{text}</textPath> */}
          </text>
        </svg>
        <span className="relative block h-16 w-16 sm:h-20 sm:w-20">
          <Image
            src={IconImage}
            alt="Logo TitikMulai"
            fill
            className="object-contain"
            sizes="80px"
          />
        </span>
      </div>
    </div>
  );
}

export function Hero() {
  const ref = useRef<HTMLDivElement | null>(null);
  const reduce = useReducedMotion() ?? false;
  const [spotlight, setSpotlight] = useState(false);
  const spotlightTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });

  useEffect(() => {
    const activate = () => {
      setSpotlight(true);
      if (spotlightTimer.current) clearTimeout(spotlightTimer.current);
      spotlightTimer.current = setTimeout(() => setSpotlight(false), 2200);
    };

    window.addEventListener("hero:activate", activate);
    return () => {
      window.removeEventListener("hero:activate", activate);
      if (spotlightTimer.current) clearTimeout(spotlightTimer.current);
    };
  }, []);

  return (
    <section id="beranda" className="bg-cream pt-10 sm:pt-14">
      <div className="mx-auto max-w-[1320px] px-5 sm:px-8">
        <div className="mx-auto max-w-[980px] text-center">
          <p className="font-script text-[52px] leading-none text-black sm:text-[76px] md:text-[96px]">
            {heroContent.script}
          </p>
          <h1 className="mt-1 font-serif text-[40px] leading-[1.05] tracking-tight text-black sm:text-[60px] md:text-[76px]">
            {heroContent.title}
          </h1>
          <p className="mx-auto mt-6 max-w-[720px] text-[15px] leading-7 text-muted sm:text-[17px]">
            {heroContent.subtitle}
          </p>
        </div>

        <div
          ref={ref}
          className="relative mx-auto mt-12 max-w-[1240px] pb-28 sm:mt-16 sm:pb-32"
        >
          <Badge />

          {scatterCards.map((card) => (
            <ScatterCard
              key={card.id}
              card={card}
              progress={scrollYProgress}
              reduce={reduce}
            />
          ))}

          {/* Photo with concave top/bottom */}
          <div className="relative overflow-hidden rounded-[8px]">
            <Link
              href="/login"
              className="group relative block h-[420px] sm:h-[520px] md:h-[620px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-black"
              aria-label="Mulai mencoba TitikMulai"
            >
              <Image
                src="/footerImage.jpg"
                alt="Ilustrasi area kota Bogor sebagai konteks analisis lokasi"
                fill
                priority
                className={`object-cover transition-transform duration-500 group-hover:scale-[1.02] ${spotlight ? "scale-[1.02]" : ""}`}
              />
              <div className="absolute inset-0 bg-gradient-to-b from-black/10 via-transparent to-black/20" />
              <div
                className={`absolute inset-0 flex items-center justify-center transition-colors duration-300 group-hover:bg-black/60 group-focus-visible:bg-black/60 ${spotlight ? "bg-black/60" : "bg-black/0"}`}
              >
                <span
                  className={`rounded-full border border-cream/40 bg-black/20 px-7 py-3 font-sans text-sm font-medium tracking-[0.14em] text-cream uppercase transition-all duration-300 group-hover:opacity-100 group-hover:translate-y-0 group-focus-visible:opacity-100 group-focus-visible:translate-y-0 ${spotlight ? "opacity-100 translate-y-0" : "opacity-0 translate-y-2"}`}
                >
                  Mulai Mencoba
                </span>
              </div>
            </Link>
            {/* concave top */}
            <svg
              className="pointer-events-none absolute -top-px left-0 w-full"
              viewBox="0 0 1440 90"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <path
                d="M0,0 L1440,0 L1440,0 C1200,90 240,90 0,0 Z"
                fill="#F2F0E9"
              />
            </svg>
            {/* concave bottom */}
            <svg
              className="pointer-events-none absolute -bottom-px left-0 w-full"
              viewBox="0 0 1440 90"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <path
                d="M0,90 L0,90 C240,0 1200,0 1440,90 L1440,90 Z"
                fill="#F2F0E9"
              />
            </svg>
          </div>
        </div>
      </div>
    </section>
  );
}
