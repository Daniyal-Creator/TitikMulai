"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef } from "react";
import {
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from "motion/react";
import { heroContent } from "@/src/data/landing";

const easeOut = [0.22, 1, 0.36, 1] as const;

const scatterCards = [
  {
    src: "/images/portrait.svg",
    alt: "",
    className:
      "left-[-4%] top-[10%] h-[120px] w-[92px] sm:left-[-1%] sm:top-[8%] sm:h-[170px] sm:w-[132px] md:left-[2%] md:top-[2%] md:h-[230px] md:w-[180px]",
    start: { x: -90, y: -50, rotate: -16, scale: 0.88 },
    end: { x: 0, y: 0, rotate: -6, scale: 1 },
    mobile: true,
  },
  {
    src: "/images/square.svg",
    alt: "",
    className:
      "right-[-4%] top-[12%] h-[108px] w-[108px] sm:right-[-1%] sm:top-[8%] sm:h-[155px] sm:w-[155px] md:right-[3%] md:top-[4%] md:h-[210px] md:w-[210px]",
    start: { x: 100, y: -40, rotate: 14, scale: 0.9 },
    end: { x: 0, y: 0, rotate: 6, scale: 1 },
    mobile: true,
  },
  {
    src: "/images/wide.svg",
    alt: "",
    className:
      "hidden md:block md:bottom-[14%] md:left-[5%] md:h-[170px] md:w-[280px]",
    start: { x: -120, y: 120, rotate: 10, scale: 0.9 },
    end: { x: 0, y: 0, rotate: -3, scale: 1 },
    mobile: false,
  },
  {
    src: "/images/report.svg",
    alt: "",
    className:
      "hidden md:block md:bottom-[12%] md:right-[5%] md:h-[220px] md:w-[170px]",
    start: { x: 130, y: 140, rotate: -14, scale: 0.9 },
    end: { x: 0, y: 0, rotate: 4, scale: 1 },
    mobile: false,
  },
];

function Badge({ reduce }: { reduce: boolean }) {
  const text = heroContent.badge.repeat(2);
  return (
    <div className="absolute left-1/2 top-0 z-30 -translate-x-1/2 -translate-y-1/2">
      <motion.div
        initial={reduce ? false : { opacity: 0, scale: 0.85, rotate: -8 }}
        animate={{ opacity: 1, scale: 1, rotate: 0 }}
        transition={{ duration: 0.9, delay: 0.55, ease: easeOut }}
      >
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
              <textPath href="#badgeCircle">{text}</textPath>
            </text>
          </svg>
          <span className="font-serif text-[22px] tracking-tight text-black sm:text-[26px]">
            TM
          </span>
        </div>
      </motion.div>
    </div>
  );
}

function ScatterCard({
  card,
  progress,
  reduce,
}: {
  card: (typeof scatterCards)[number];
  progress: ReturnType<typeof useScroll>["scrollYProgress"];
  reduce: boolean;
}) {
  const x = useTransform(progress, [0, 0.45], [card.start.x, card.end.x]);
  const y = useTransform(progress, [0, 0.45], [card.start.y, card.end.y]);
  const rotate = useTransform(
    progress,
    [0, 0.45],
    [card.start.rotate, card.end.rotate],
  );
  const scale = useTransform(
    progress,
    [0, 0.45],
    [card.start.scale, card.end.scale],
  );
  const opacity = useTransform(progress, [0, 0.15, 0.45], [0.35, 0.72, 0.95]);

  if (reduce) return null;

  return (
    <motion.div
      className={`absolute z-20 overflow-hidden rounded-[16px] shadow-[0_10px_30px_rgba(1,1,1,0.12)] ring-1 ring-black/5 ${card.className}`}
      style={{ x, y, rotate, scale, opacity }}
      aria-hidden="true"
    >
      <Image
        src={card.src}
        alt={card.alt}
        fill
        className="object-cover"
        sizes="280px"
      />
      <div className="absolute inset-0 bg-gradient-to-b from-white/10 to-black/10" />
    </motion.div>
  );
}

export function Hero() {
  const reduce = useReducedMotion() ?? false;
  const sectionRef = useRef<HTMLElement>(null);
  const photoRef = useRef<HTMLDivElement>(null);

  const { scrollYProgress: photoProgress } = useScroll({
    target: photoRef,
    offset: ["start end", "end start"],
  });
  const parallaxY = useTransform(photoProgress, [0, 1], ["-5%", "5%"]);

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start start", "end start"],
  });
  const headlineY = useTransform(scrollYProgress, [0, 0.6], [0, -40]);
  const headlineOpacity = useTransform(scrollYProgress, [0, 0.35], [1, 0.92]);

  const textInitial = reduce
    ? false
    : { opacity: 0, y: 28, filter: "blur(8px)" };
  const textAnimate = { opacity: 1, y: 0, filter: "blur(0px)" };

  return (
    <section
      ref={sectionRef}
      id="beranda"
      className="bg-cream pt-10 sm:pt-14 overflow-clip"
    >
      <div className="mx-auto max-w-[1320px] px-5 sm:px-8">
        <motion.div
          className="mx-auto max-w-[980px] text-center"
          style={
            reduce ? undefined : { y: headlineY, opacity: headlineOpacity }
          }
        >
          <motion.p
            className="font-script text-[52px] leading-none text-black sm:text-[76px] md:text-[96px]"
            initial={textInitial}
            animate={textAnimate}
            transition={{ duration: 0.9, delay: 0.05, ease: easeOut }}
          >
            {heroContent.script}
          </motion.p>
          <motion.h1
            className="mt-1 font-serif text-[40px] leading-[1.05] tracking-tight text-black sm:text-[60px] md:text-[76px]"
            initial={textInitial}
            animate={textAnimate}
            transition={{ duration: 0.9, delay: 0.18, ease: easeOut }}
          >
            {heroContent.title}
          </motion.h1>
          <motion.p
            className="mx-auto mt-6 max-w-[720px] text-[15px] leading-7 text-muted sm:text-[17px]"
            initial={
              reduce ? false : { opacity: 0, y: 20, filter: "blur(6px)" }
            }
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            transition={{ duration: 0.8, delay: 0.32, ease: easeOut }}
          >
            {heroContent.subtitle}
          </motion.p>
        </motion.div>

        <div className="relative mx-auto mt-12 max-w-[1240px] pb-28 sm:mt-16 sm:pb-32">
          <Badge reduce={reduce} />

          {scatterCards.map((card) => (
            <ScatterCard
              key={card.src}
              card={card}
              progress={scrollYProgress}
              reduce={reduce}
            />
          ))}

          <motion.div
            ref={photoRef}
            className="relative z-10 overflow-hidden rounded-[8px]"
            initial={reduce ? false : { opacity: 0, scale: 1.05, y: 30 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 1.15, delay: 0.22, ease: easeOut }}
            style={{ transformOrigin: "center bottom" }}
          >
            <Link
              href="/login"
              className="group relative block h-[420px] sm:h-[520px] md:h-[620px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-black"
              aria-label="Mulai mencoba TitikMulai"
            >
              <motion.div
                className="absolute inset-0"
                style={reduce ? undefined : { y: parallaxY, scale: 1.1 }}
              >
                <Image
                  src="/images/hero.svg"
                  alt="Ilustrasi area kota Bogor sebagai konteks analisis lokasi"
                  fill
                  priority
                  className="object-cover transition-transform duration-500 group-hover:scale-[1.02]"
                />
              </motion.div>
              <div className="absolute inset-0 bg-gradient-to-b from-black/10 via-transparent to-black/25" />

              {/* product-signature pin pulse */}
              <div
                className="absolute left-[58%] top-[46%] z-10 hidden sm:block"
                aria-hidden="true"
              >
                <span className="relative flex h-5 w-5">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-orange/70 motion-reduce:hidden" />
                  <span className="relative inline-flex h-5 w-5 rounded-full border-2 border-white bg-orange shadow" />
                </span>
              </div>

              <div className="absolute inset-0 z-10 flex items-center justify-center bg-black/0 transition-colors duration-300 group-hover:bg-black/60 group-focus-visible:bg-black/60">
                <span className="rounded-full border border-cream/40 bg-black/20 px-7 py-3 font-sans text-sm font-medium tracking-[0.14em] text-cream uppercase opacity-0 translate-y-2 transition-all duration-300 group-hover:opacity-100 group-hover:translate-y-0 group-focus-visible:opacity-100 group-focus-visible:translate-y-0">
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
          </motion.div>

          <motion.div
            className="mt-6 flex items-center justify-center gap-3 text-muted"
            initial={reduce ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.8, delay: 1.1, ease: easeOut }}
          >
            <span className="h-px w-10 bg-black/15" />
            <span className="text-[11px] tracking-[0.2em] uppercase">
              Scroll untuk melihat analisis
            </span>
            <span className="h-px w-10 bg-black/15" />
          </motion.div>
        </div>
      </div>
    </section>
  );
}
