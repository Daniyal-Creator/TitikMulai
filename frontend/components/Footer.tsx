import { footerContent } from "@/src/data/landing";
import { Reveal } from "@/components/Reveal";
import FooterImage from "/public/footerImage.jpg";
import { ParallaxImage } from "@/components/ParallaxImage";

export function Footer() {
  return (
    <footer id="kontak" className="bg-black text-white">
      <div className="mx-auto max-w-[1320px] px-5 pt-16 sm:px-8 sm:pt-20">
        <Reveal>
          <div className="grid gap-12 lg:grid-cols-[1fr_2fr] lg:gap-8">
            <div className="max-w-[340px]">
              <p className="font-script text-[46px] leading-none text-white">
                TitikMulai
              </p>
              <p className="mt-5 text-[15px] leading-7 text-white/65">
                {footerContent.brand}
              </p>
              <div className="mt-8 flex gap-3">
                {["IG", "FB", "IN", "X"].map((s) => (
                  <span
                    key={s}
                    aria-hidden="true"
                    className="flex h-10 w-10 items-center justify-center rounded-full border border-white/20 text-[11px] tracking-wide text-white/50"
                    title="Placeholder ikon sosial (belum ada tautan resmi)"
                  >
                    {s}
                  </span>
                ))}
              </div>
              <p className="mt-3 text-[11px] text-white/35">
                Ikon sosial: placeholder, belum ada tautan resmi.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-8 sm:grid-cols-3">
              {footerContent.columns.map((col) => (
                <div key={col.title}>
                  <h3 className="text-sm font-medium text-white">
                    {col.title}
                  </h3>
                  <ul className="mt-5 space-y-3">
                    {col.links.map((link) => (
                      <li key={link.label}>
                        <a
                          href={link.href}
                          className="text-[14px] text-white/60 transition hover:text-white"
                        >
                          {link.label}
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </Reveal>

        <Reveal delay={0.05}>
          <div className="mt-14 border-t border-white/15 pt-8">
            <div className="flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
              <div className="max-w-[420px]">
                <p className="font-serif text-[34px] leading-[1.15] sm:text-[42px]">
                  {footerContent.cta}
                </p>
                <div className="mt-6 flex items-center gap-3">
                  <div className="flex-1 rounded-full border border-white/20 px-5 py-3.5 text-sm text-white/45">
                    Tulis brief usahamu di bagian atas
                  </div>
                  <a
                    href="#beranda"
                    className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white text-black transition duration-200 hover:bg-cream hover:-translate-y-0.5 active:scale-[0.97]"
                    aria-label="Kembali ke form analisis"
                  >
                    â†‘
                  </a>
                </div>
              </div>
              <div className="md:text-right">
                <p className="text-sm text-white/50">
                  {footerContent.contactLabel}
                </p>
                <p className="mt-2 font-serif text-[28px] text-white sm:text-[34px]">
                  {footerContent.contactValue}
                </p>
              </div>
            </div>
          </div>
        </Reveal>

        <Reveal delay={0.1} y={20}>
          <div className="relative mt-12 overflow-hidden rounded-[24px]">
            <ParallaxImage
              src={FooterImage}
              alt="Suasana malam Kota Bogor"
              containerClassName="relative h-[260px] sm:h-[340px] md:h-[420px] overflow-hidden"
              className="object-cover"
              overlayClassName="absolute inset-0 bg-black/35"
            />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-center overflow-hidden">
              <p className="translate-y-[18%] font-serif text-[18vw] leading-[0.85] tracking-tight text-white/90 md:text-[14vw]">
                {/*  */}
              </p>
            </div>
          </div>
        </Reveal>

        <div className="flex flex-col gap-4 border-t border-white/10 py-7 text-[13px] text-white/45 sm:flex-row sm:items-center sm:justify-between">
          <p>{footerContent.copyright}</p>
          <p className="max-w-[420px] sm:text-right">{footerContent.note}</p>
        </div>
      </div>
    </footer>
  );
}
