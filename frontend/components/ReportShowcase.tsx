"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import ReportImage from "/public/pemandangan.jpg";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { Swiper, SwiperSlide } from "swiper/react";
import type { Swiper as SwiperType } from "swiper";
import "swiper/css";
import { showcaseSlides } from "@/src/data/landing";
import { Reveal } from "@/components/Reveal";

export function ReportShowcase() {
  const mainRef = useRef<SwiperType | null>(null);
  const chipsRef = useRef<SwiperType | null>(null);
  const [active, setActive] = useState(0);

  const goTo = (idx: number) => {
    mainRef.current?.slideToLoop(idx);
    chipsRef.current?.slideTo(idx);
  };

  return (
    <section id="laporan" className="bg-cream py-20 sm:py-24 overflow-hidden">
      <div className="mx-auto max-w-[1320px] px-5 sm:px-8">
        <Reveal>
          <div className="mx-auto max-w-[760px] text-center">
            <p className="text-xs font-medium tracking-[0.2em] text-muted uppercase">
              Pratinjau Laporan
            </p>
            <h2 className="mt-4 font-serif text-[42px] leading-[1.1] tracking-tight text-black sm:text-[58px]">
              Setiap analisis punya{" "}
              <span className="font-script text-[1.15em]">cerita</span> datanya
              sendiri.
            </h2>
            <p className="mx-auto mt-5 max-w-[640px] text-[15px] leading-7 text-muted">
              Lihat contoh isi laporan dan pesan WhatsApp. Ini hanya pratinjau —
              tidak ada pesan terkirim tanpa Persetujuan Aksi.
            </p>
          </div>
        </Reveal>

        <Reveal delay={0.1} y={32}>
          <div className="relative mt-12">
            <div className="relative overflow-hidden rounded-[28px]">
              <div className="relative h-[520px] sm:h-[560px] md:h-[620px]">
                <Image
                  src={ReportImage}
                  alt="Latar pratinjau laporan analisis lokasi"
                  fill
                  className="object-cover"
                />
                <div className="absolute inset-0 bg-black/20" />
              </div>

              <div className="absolute inset-0 flex items-center justify-center px-5 sm:px-16">
                <div className="w-full max-w-[560px] rounded-[24px] bg-white p-5 shadow-lg sm:p-7">
                  <Swiper
                    onSwiper={(s) => (mainRef.current = s)}
                    onSlideChange={(s) => {
                      setActive(s.realIndex);
                      chipsRef.current?.slideTo(s.realIndex);
                    }}
                    slidesPerView={1}
                    loop
                    speed={450}
                    autoHeight
                  >
                    {showcaseSlides.map((slide) => (
                      <SwiperSlide key={slide.id}>
                        <div className="flex gap-5">
                          <div className="relative hidden h-[210px] w-[170px] shrink-0 overflow-hidden rounded-[16px] sm:block">
                            <Image
                              src={slide.image}
                              alt={slide.title}
                              fill
                              className="object-cover"
                            />
                          </div>
                          <div className="flex min-w-0 flex-1 flex-col">
                            <p className="text-[11px] font-medium tracking-[0.16em] text-muted uppercase">
                              {slide.chip}
                            </p>
                            <h3 className="mt-3 font-serif text-[30px] leading-[1.1] text-black">
                              {slide.title}
                            </h3>
                            <p className="mt-4 text-[14px] leading-7 text-muted">
                              {slide.body}
                            </p>
                            <div className="mt-6 flex items-center justify-between gap-4">
                              <div className="flex items-center gap-3">
                                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-cream text-black font-serif text-sm">
                                  TM
                                </span>
                                <div>
                                  <p className="text-sm font-medium text-black">
                                    TitikMulai
                                  </p>
                                  <p className="text-xs text-muted">
                                    {slide.meta}
                                  </p>
                                </div>
                              </div>
                              <div className="flex gap-1.5">
                                {showcaseSlides.map((s, i) => (
                                  <button
                                    key={s.id}
                                    type="button"
                                    aria-label={`Lihat ${s.chip}`}
                                    onClick={() => goTo(i)}
                                    className={`h-2 rounded-full transition-all ${i === active ? "w-5 bg-black" : "w-2 bg-black/20"}`}
                                  />
                                ))}
                              </div>
                            </div>
                          </div>
                        </div>
                      </SwiperSlide>
                    ))}
                  </Swiper>
                </div>
              </div>

              <button
                type="button"
                aria-label="Pratinjau sebelumnya"
                onClick={() => mainRef.current?.slidePrev()}
                className="absolute left-4 top-1/2 z-10 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-black shadow transition hover:bg-white sm:left-8"
              >
                <ArrowLeft size={18} />
              </button>
              <button
                type="button"
                aria-label="Pratinjau berikutnya"
                onClick={() => mainRef.current?.slideNext()}
                className="absolute right-4 top-1/2 z-10 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-black shadow transition hover:bg-white sm:right-8"
              >
                <ArrowRight size={18} />
              </button>
            </div>
          </div>
        </Reveal>

        {/* Chips row */}
        <Reveal delay={0.15} y={16}>
          <div className="mt-8">
            <Swiper
              onSwiper={(s) => (chipsRef.current = s)}
              slidesPerView="auto"
              spaceBetween={16}
              grabCursor
              className="!pb-2"
            >
              {showcaseSlides.map((slide, idx) => {
                const isActive = idx === active;
                return (
                  <SwiperSlide
                    key={slide.id}
                    className="!w-[240px] sm:!w-[280px]"
                  >
                    <button
                      type="button"
                      onClick={() => goTo(idx)}
                      className={`flex w-full items-center gap-4 rounded-full border px-3 py-3 text-left transition ${
                        isActive
                          ? "border-black/20 bg-white shadow-sm"
                          : "border-black/10 bg-transparent hover:bg-white/60"
                      }`}
                      aria-pressed={isActive}
                      aria-label={`Tampilkan ${slide.chip}`}
                    >
                      <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-full bg-cream">
                        <Image
                          src={slide.image}
                          alt=""
                          fill
                          className="object-cover"
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-black">
                          {slide.chip}
                        </p>
                        <p className="truncate text-xs text-muted">
                          {slide.chipSub}
                        </p>
                      </div>
                    </button>
                  </SwiperSlide>
                );
              })}
            </Swiper>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
