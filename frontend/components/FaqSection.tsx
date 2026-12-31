"use client";

import { useState } from "react";
import { faqItems } from "@/src/data/landing";
import { Reveal } from "@/components/Reveal";

export function FaqSection() {
  const [openIndex, setOpenIndex] = useState<number>(0);

  return (
    <section id="faq" className="bg-white py-20 sm:py-24">
      <div className="mx-auto max-w-[1320px] px-5 sm:px-8">
        <Reveal>
          <div className="max-w-[760px]">
            <p className="text-xs font-medium tracking-[0.2em] text-muted uppercase">
              FAQ
            </p>
            <h2 className="mt-4 font-serif text-[42px] leading-[1.1] tracking-tight text-black sm:text-[58px]">
              Pertanyaan yang sering <br />
              <span className="font-serif text-[1.1em]">ditanyakan.</span>
            </h2>
          </div>
        </Reveal>

        <div className="mt-12 border-t border-black/10">
          {faqItems.map((item, idx) => {
            const isOpen = openIndex === idx;
            return (
              <Reveal key={item.q} delay={idx * 0.04} y={12}>
                <div className="border-b border-black/10">
                  <button
                    type="button"
                    className="flex w-full items-start justify-between gap-6 py-6 text-left"
                    aria-expanded={isOpen}
                    aria-controls={`faq-panel-${idx}`}
                    id={`faq-btn-${idx}`}
                    onClick={() => setOpenIndex(isOpen ? -1 : idx)}
                  >
                    <span className="font-serif text-[22px] leading-[1.25] text-black sm:text-[28px]">
                      {item.q}
                    </span>
                    <span
                      className={`mt-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-black/15 text-xl leading-none text-black transition-transform duration-300 ${isOpen ? "rotate-45" : ""}`}
                      aria-hidden="true"
                    >
                      +
                    </span>
                  </button>
                  <div
                    id={`faq-panel-${idx}`}
                    role="region"
                    aria-labelledby={`faq-btn-${idx}`}
                    className={`grid transition-all duration-300 ease-out ${isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}
                  >
                    <div className="overflow-hidden">
                      <p className="max-w-[820px] pb-7 text-[15px] leading-7 text-muted">
                        {item.a}
                      </p>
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
