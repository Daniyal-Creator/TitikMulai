"use client";

import { useState } from "react";
import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import { featureItems } from "@/src/data/landing";
import { Reveal } from "@/components/Reveal";

export function FeaturesAccordion() {
  const [active, setActive] = useState(2); // 03 default

  return (
    <section id="fitur" className="bg-white py-20 sm:py-24">
      <div className="mx-auto max-w-[1320px] px-5 sm:px-8">
        <Reveal>
          <div className="max-w-[760px]">
            <p className="text-xs font-medium tracking-[0.2em] text-muted uppercase">
              Fitur Utama
            </p>
            <h2 className="mt-4 font-serif text-[42px] leading-[1.1] tracking-tight text-black sm:text-[58px]">
              Semua yang kamu butuhkan{" "}<br/>
              <span className="font-script text-[1.1em]">sebelum mulai.</span>
            </h2>
          </div>
        </Reveal>

        <div className="mt-12 border-t border-black/10">
          {featureItems.map((item, idx) => {
            const isOpen = active === idx;
            return (
              <Reveal key={item.num} delay={idx * 0.05} y={16}>
                <div className="border-b border-black/10">
                  <button
                    type="button"
                    className="flex w-full items-center gap-5 py-7 text-left sm:gap-8"
                    aria-expanded={isOpen}
                    aria-controls={`feature-panel-${item.num}`}
                    id={`feature-btn-${item.num}`}
                    onClick={() => setActive(isOpen ? -1 : idx)}
                  >
                    <span className="w-10 font-serif text-[22px] text-muted sm:text-[26px]">
                      {item.num}
                    </span>
                    <span className="flex-1 font-serif text-[28px] leading-[1.15] text-black sm:text-[40px]">
                      {item.title}
                    </span>
                    {!isOpen && (
                      <span className="relative hidden h-[58px] w-[110px] shrink-0 overflow-hidden rounded-full sm:block">
                        <Image
                          src={item.image}
                          alt=""
                          fill
                          className="object-cover"
                        />
                      </span>
                    )}
                    <span
                      className={`ml-auto flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-black/15 transition-transform duration-300 ${isOpen ? "rotate-45" : ""}`}
                    >
                      <span className="text-xl leading-none text-black">+</span>
                    </span>
                  </button>

                  <div
                    id={`feature-panel-${item.num}`}
                    role="region"
                    aria-labelledby={`feature-btn-${item.num}`}
                    className={`grid transition-all duration-300 ease-out ${isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}
                  >
                    <div className="overflow-hidden">
                      <div className="grid gap-8 pb-10 md:grid-cols-[1fr_420px] md:items-end lg:grid-cols-[1fr_500px]">
                        <div className="max-w-[520px] pl-0 sm:pl-[72px]">
                          <p className="text-[15px] leading-7 text-muted">
                            {item.description}
                          </p>
                          <a
                            href="#cara-kerja"
                            className="mt-7 inline-flex items-center gap-3 rounded-full bg-black px-6 py-3.5 text-sm font-medium text-white transition hover:bg-black/85"
                          >
                            Pelajari alur
                            <ArrowUpRight size={16} />
                          </a>
                        </div>
                        <div className="relative aspect-[4/3.6] overflow-hidden rounded-[20px] bg-cream">
                          <Image
                            src={item.image}
                            alt={item.title}
                            fill
                            className={`object-cover transition-transform duration-700 ease-out ${isOpen ? "scale-100" : "scale-[1.03]"}`}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
