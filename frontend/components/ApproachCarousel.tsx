"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import { Swiper, SwiperSlide } from "swiper/react";
import type { Swiper as SwiperType } from "swiper";
import "swiper/css";
import { approachSlides } from "@/src/data/landing";
import { Reveal } from "@/components/Reveal";

const SLOT = 230; // 217 card + 13 gap

function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n));
}
function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

function applyCardStyles(swiper: SwiperType) {
  const slides = swiper.slides;
  if (!slides) return;
  for (let i = 0; i < slides.length; i += 1) {
    const slideEl = slides[i] as HTMLElement & { progress?: number };
    const p = slideEl.progress ?? 0;
    const ap = Math.abs(p);
    const card = slideEl.querySelector<HTMLElement>("[data-card]");
    const innerActive = slideEl.querySelector<HTMLElement>(
      "[data-inner='active']",
    );
    const innerSide = slideEl.querySelector<HTMLElement>("[data-inner='side']");
    const innerFar = slideEl.querySelector<HTMLElement>("[data-inner='far']");
    if (!card || !innerActive || !innerSide || !innerFar) continue;

    const width = 217 + 45 * (1 - Math.min(ap, 1));
    const shift = clamp(p, -1, 1) * 105;
    const height =
      ap <= 1 ? lerp(385, 280, ap) : lerp(280, 185, Math.min(ap - 1, 1));

    card.style.width = `${width}px`;
    card.style.height = `${height}px`;
    card.style.transform = `translateX(calc(-50% + ${shift}px))`;
    const z = String(20 - Math.round(ap * 10));
    card.style.zIndex = z;
    (slideEl as HTMLElement).style.zIndex = z;

    // cross-fade: active (ap 0->0.6), side (0.4->1->1.4), far (1.2->2)
    const activeOp = clamp(1 - ap / 0.55, 0, 1);
    const farOp = clamp((ap - 1.1) / 0.6, 0, 1);
    const sideOp = clamp(1 - activeOp - farOp, 0, 1);
    innerActive.style.opacity = String(activeOp);
    innerSide.style.opacity = String(sideOp);
    innerFar.style.opacity = String(farOp);
    innerActive.style.pointerEvents = activeOp > 0.6 ? "auto" : "none";
    innerSide.style.pointerEvents = sideOp > 0.6 ? "auto" : "none";
    innerFar.style.pointerEvents = "none";
  }
}

export function ApproachCarousel() {
  const swiperRef = useRef<SwiperType | null>(null);
  const [active, setActive] = useState(0);
  const total = approachSlides.length;
  // duplicate for loop safety
  const items = [...approachSlides, ...approachSlides];

  const sync = (swiper: SwiperType) => {
    applyCardStyles(swiper);
  };

  return (
    <section
      id="cara-kerja"
      className="relative overflow-hidden bg-cream py-20 sm:py-28"
    >
      <div className="pointer-events-none absolute left-1/2 top-24 -translate-x-1/2 select-none font-serif text-[180px] leading-none text-black/[0.03] sm:text-[260px]">
        {String((active % total) + 1).padStart(2, "0")}
      </div>
      <div className="mx-auto max-w-[1320px] px-5 sm:px-8">
        <Reveal>
          <div className="mx-auto max-w-[760px] text-center">
            <p className="text-xs font-medium tracking-[0.2em] text-muted uppercase">
              Cara Kerja
            </p>
            <h2 className="mt-4 font-serif text-[42px] leading-[1.1] tracking-tight text-black sm:text-[58px]">
              The <span className="font-script text-[1.15em]">TitikMulai</span>{" "}
              Approach
            </h2>
            <p className="mx-auto mt-5 max-w-[680px] text-[15px] leading-7 sm:text-[16px]">
              <span className="text-black">
                Dari brief sampai laporan, agen bekerja mengikuti rencana yang
                kamu setujui.
              </span>{" "}
              <span className="text-muted">
                Setiap angka bisa ditelusuri, dan keputusan penting tetap di
                tanganmu.
              </span>
            </p>
          </div>
        </Reveal>
      </div>

      <Reveal delay={0.1} y={20}>
        <div className="mt-12 overflow-hidden sm:mt-16">
          <Swiper
            onSwiper={(s) => {
              swiperRef.current = s;
              requestAnimationFrame(() => sync(s));
            }}
            onSetTranslate={sync}
            onProgress={sync}
            onSlideChange={(s) => setActive(s.realIndex % total)}
            onSetTransition={(s, duration) => {
              const slides = s.slides;
              if (!slides) return;
              for (let i = 0; i < slides.length; i += 1) {
                const slideEl = slides[i] as HTMLElement;
                const card = slideEl.querySelector<HTMLElement>("[data-card]");
                const inners =
                  slideEl.querySelectorAll<HTMLElement>("[data-inner]");
                if (card) card.style.transitionDuration = `${duration}ms`;
                inners.forEach(
                  (el) => (el.style.transitionDuration = `${duration}ms`),
                );
              }
            }}
            slidesPerView="auto"
            centeredSlides
            loop
            speed={500}
            spaceBetween={0}
            watchSlidesProgress
            slideToClickedSlide
            className="tm-swiper !overflow-visible"
            style={{ paddingBottom: 40 }}
          >
            {items.map((slide, idx) => (
              <SwiperSlide
                key={`${slide.id}-${idx}`}
                style={{ width: SLOT, height: 430 }}
              >
                <div className="relative h-full w-full">
                  <div
                    data-card
                    className="absolute left-1/2 top-0 overflow-hidden"
                    style={{
                      width: 217,
                      height: 280,
                      transform: "translateX(-50%)",
                      willChange: "transform,width,height",
                    }}
                  >
                    {/* Active (center) */}
                    <div
                      data-inner="active"
                      className="absolute inset-0 rounded-[20px] transition-opacity"
                      style={{ opacity: 0 }}
                    >
                      <Image
                        src={slide.image}
                        alt={slide.title}
                        fill
                        className="object-cover"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
                      <div className="absolute right-4 top-4 flex h-11 w-11 items-center justify-center rounded-full bg-white/20 text-white backdrop-blur-sm ring-1 ring-white/40">
                        <ArrowUpRight size={18} />
                      </div>
                      <div className="absolute inset-x-0 bottom-0 p-6 text-white">
                        <p className="text-[11px] tracking-[0.16em] uppercase text-white/70">
                          {slide.step}
                        </p>
                        <h3 className="mt-2 font-serif text-[30px] leading-[1.1]">
                          {slide.title}
                        </h3>
                        <p className="mt-3 text-[13px] leading-6 text-white/80">
                          {slide.description}
                        </p>
                      </div>
                    </div>

                    {/* Side */}
                    <div
                      data-inner="side"
                      className="absolute inset-0 rounded-[20px] bg-white transition-opacity"
                      style={{ opacity: 1 }}
                    >
                      <div className="p-3 pb-0">
                        <div className="relative h-[150px] w-full overflow-hidden rounded-[14px]">
                          <Image
                            src={slide.image}
                            alt={slide.title}
                            fill
                            className="object-cover"
                          />
                        </div>
                      </div>
                      <div className="absolute right-5 top-5 flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-black shadow-sm">
                        <ArrowUpRight size={16} />
                      </div>
                      <div className="px-5 pb-5 pt-4">
                        <p className="text-[11px] tracking-[0.14em] uppercase text-muted">
                          {slide.step}
                        </p>
                        <h3 className="mt-2 font-serif text-[24px] leading-[1.15] text-black">
                          {slide.title}
                        </h3>
                        <p className="mt-2 text-[13px] leading-6 text-muted">
                          {slide.description}
                        </p>
                      </div>
                    </div>

                    {/* Far */}
                    <div
                      data-inner="far"
                      className="absolute inset-0 overflow-hidden rounded-[20px] transition-opacity"
                      style={{ opacity: 0 }}
                    >
                      <Image
                        src={slide.image}
                        alt={slide.title}
                        fill
                        className="object-cover"
                      />
                    </div>
                  </div>
                </div>
              </SwiperSlide>
            ))}
          </Swiper>
        </div>
      </Reveal>

      <Reveal delay={0.15} y={12}>
        <div className="mx-auto mt-6 flex max-w-[1320px] items-center justify-center gap-5 px-5">
          <button
            type="button"
            aria-label="Slide sebelumnya"
            onClick={() => swiperRef.current?.slidePrev()}
            className="flex h-14 w-14 items-center justify-center rounded-full border border-black/15 bg-white text-black transition hover:bg-cream"
          >
            <ArrowLeft size={20} />
          </button>
          <span className="w-8 text-center font-serif text-[28px] text-black">
            {String((active % total) + 1).padStart(2, "0")}
          </span>
          <div className="relative h-[3px] w-40 overflow-hidden rounded-full bg-black/10 sm:w-56">
            <div
              className="h-full rounded-full bg-black transition-all duration-300"
              style={{ width: `${(((active % total) + 1) / total) * 100}%` }}
            />
          </div>
          <span className="w-8 text-center font-serif text-[28px] text-muted">
            {String(total).padStart(2, "0")}
          </span>
          <button
            type="button"
            aria-label="Slide berikutnya"
            onClick={() => swiperRef.current?.slideNext()}
            className="flex h-14 w-14 items-center justify-center rounded-full bg-black text-white transition hover:bg-black/80"
          >
            <ArrowRight size={20} />
          </button>
        </div>
      </Reveal>
    </section>
  );
}
