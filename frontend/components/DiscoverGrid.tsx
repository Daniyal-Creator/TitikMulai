import Image from "next/image";
import { ArrowUpRight, Star, MapPin } from "lucide-react";
import { analysisExamples } from "@/src/data/landing";
import { Reveal, Stagger, StaggerItem } from "@/components/Reveal";
import { ImageReveal } from "@/components/ImageReveal";

export function DiscoverGrid() {
  return (
    <section id="contoh-analisis" className="bg-cream py-20 sm:py-24">
      <div className="mx-auto max-w-[1320px] px-5 sm:px-8">
        <Reveal>
          <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="text-xs font-medium tracking-[0.2em] text-muted uppercase">
                Contoh Analisis
              </p>
              <h2 className="mt-4 font-serif text-[42px] leading-[1.1] tracking-tight text-black sm:text-[58px]">
                <span className="font-script text-[1.2em]">L</span>ihat gambaran
                lokasinya
              </h2>
            </div>
            <p className="max-w-[420px] text-[15px] leading-7 text-muted">
              Contoh bagaimana hasil analisis ditampilkan: skor, label,
              peringkat kota, dan estimasi omzet. Semua kartu di bawah adalah{" "}
              <span className="text-black font-medium">contoh data</span>.
            </p>
          </div>
        </Reveal>

        <Stagger
          className="mt-12 grid gap-x-7 gap-y-10 md:grid-cols-2 lg:grid-cols-3"
          stagger={0.08}
        >
          {analysisExamples.map((item) => (
            <StaggerItem key={item.id}>
              <article className="group transition-transform duration-300 hover:-translate-y-1">
                <ImageReveal className="relative overflow-hidden rounded-[22px]">
                  <div className="relative aspect-[4/4.8]">
                    <Image
                      src={item.image}
                      alt={`Contoh analisis ${item.name} di ${item.area}`}
                      fill
                      className="object-cover transition duration-700 group-hover:scale-[1.04]"
                    />
                  </div>
                  <div className="absolute left-4 top-4 flex flex-wrap gap-2">
                    <span className="rounded-full bg-white px-4 py-2 text-[12px] font-medium text-black shadow-sm">
                      {item.badgeType}
                    </span>
                    <span className="rounded-full border border-white/60 bg-black/10 px-4 py-2 text-[12px] font-medium text-white backdrop-blur-sm">
                      {item.badgeStatus}
                    </span>
                  </div>
                </ImageReveal>

                <div className="mt-5">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="flex items-center gap-1.5 text-[13px] text-muted">
                        <MapPin size={14} className="text-orange" />
                        {item.area}
                      </p>
                      <h3 className="mt-2 font-serif text-[30px] leading-[1.15] text-black">
                        {item.name}
                      </h3>
                    </div>
                    <span className="mt-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-black/20 text-black transition group-hover:bg-black group-hover:text-white">
                      <ArrowUpRight size={18} />
                    </span>
                  </div>

                  <div className="mt-5 border-t border-black/10 pt-4">
                    <div className="flex items-end justify-between gap-4">
                      <div>
                        <div className="flex items-center gap-2 text-[13px] text-black">
                          <Star size={14} className="fill-orange text-orange" />
                          <span className="font-medium">{item.score}</span>
                          <span className="text-muted">
                            A{"\u00B7"} {item.label}
                          </span>
                        </div>
                        <p className="mt-1 text-[12px] text-muted">
                          {item.rank}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-serif text-[28px] leading-none text-black">
                          {item.revenue}
                        </p>
                        <p className="mt-1 text-[11px] text-muted">
                          Estimasi omzet (contoh)
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </article>
            </StaggerItem>
          ))}
        </Stagger>

        <Reveal delay={0.05} y={10}>
          <p className="mt-8 text-center text-xs text-muted">
            *Contoh data untuk tampilan. Angka bukan hasil analisis nyata.
          </p>
        </Reveal>
      </div>
    </section>
  );
}
