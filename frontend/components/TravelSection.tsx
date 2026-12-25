import { Target, SlidersHorizontal, ShieldCheck, Send } from "lucide-react";
import { whyPoints } from "@/src/data/landing";
import TravelImage from "/public/pemandangan.jpg";
import { Reveal, Stagger, StaggerItem } from "@/components/Reveal";
import { CountUp } from "@/components/CountUp";
import { ParallaxImage } from "@/components/ParallaxImage";

const icons = {
  target: Target,
  sliders: SlidersHorizontal,
  shield: ShieldCheck,
  send: Send,
} as const;

export function TravelSection() {
  // Mobile: show only non-empty. Desktop: keep checkerboard with empties.
  const mobileItems = whyPoints.filter((p) => p.type !== "empty");

  const renderCard = (item: (typeof whyPoints)[number], idx: number) => {
    if (item.type === "empty") {
      return (
        <div
          key={`empty-${idx}`}
          className="hidden min-h-[240px] lg:block"
          aria-hidden="true"
        />
      );
    }
    if (item.type === "stat") {
      return (
        <StaggerItem key={`stat-${idx}`}>
          <div className="flex min-h-[220px] flex-col justify-end border border-white/35 p-7 text-white sm:p-8">
            <p className="font-serif text-[52px] leading-none sm:text-[64px]">
              <CountUp value={item.value} />
            </p>
            <p className="mt-4 text-[16px] font-medium">{item.label}</p>
            <p className="mt-2 text-sm text-white/70">{item.note}</p>
          </div>
        </StaggerItem>
      );
    }
    const Icon = icons[item.icon as keyof typeof icons];
    return (
      <StaggerItem key={`card-${idx}`}>
        <div className="flex min-h-[220px] flex-col justify-between bg-white p-7 sm:p-8 transition-transform duration-300 hover:-translate-y-1">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-cream text-black">
            <Icon size={22} />
          </div>
          <div className="mt-8">
            <h3 className="font-serif text-[28px] leading-[1.15] text-black">
              {item.title}
            </h3>
            <p className="mt-3 text-[14px] leading-7 text-muted">
              {item.description}
            </p>
          </div>
        </div>
      </StaggerItem>
    );
  };

  return (
    <section className="relative overflow-hidden bg-gradient-to-b from-blue-start to-blue-end pt-20 sm:pt-24 pb-25">
      <div className="mx-auto max-w-[1320px] px-5 sm:px-8">
        <Reveal>
          <div className="mx-auto max-w-[760px] text-center text-white">
            <p className="text-xs font-medium tracking-[0.2em] text-white/70 uppercase">
              Kenapa TitikMulai
            </p>
            <h2 className="mt-4 font-serif text-[42px] leading-[1.1] tracking-tight sm:text-[58px]">
              Keputusan lokasi,{" "}
              <span className="font-script text-[1.15em]">lebih jelas.</span>
            </h2>
            <p className="mx-auto mt-5 max-w-[640px] text-[15px] leading-7 text-white/80">
              Bukan formulir hitam-putih. Agen membantu menganalisis, tapi kamu
              tetap pegang kendali di setiap keputusan penting.
            </p>
          </div>
        </Reveal>

        {/* Mobile/tablet: no empty cells */}
        <Stagger
          className="mt-12 grid grid-cols-1 gap-0 sm:grid-cols-2 lg:hidden"
          stagger={0.08}
        >
          {mobileItems.map((item, idx) => renderCard(item, idx))}
        </Stagger>
        {/* Desktop: checkerboard with empty cells */}
        <Stagger
          className="mt-12 hidden grid-cols-4 gap-0 lg:grid"
          stagger={0.08}
        >
          {whyPoints.map((item, idx) => renderCard(item, idx))}
        </Stagger>
      </div>

      {/* <ParallaxImage
        src={TravelImage}
        alt="Ilustrasi peta dan area Kota Bogor"
        containerClassName="relative mt-0 h-[260px] sm:h-[340px] md:h-[420px] overflow-hidden"
        className="object-cover object-center"
        overlayClassName="absolute inset-0 bg-gradient-to-b from-blue-end/30 via-transparent to-blue-end/10"
      /> */}
    </section>
  );
}
