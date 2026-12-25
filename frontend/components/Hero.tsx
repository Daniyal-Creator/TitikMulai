import Image from "next/image";
import Link from "next/link";
import { MapPin, Store, Wallet, Users } from "lucide-react";
import { heroContent, briefFormFields } from "@/src/data/landing";

function Badge() {
  const text = heroContent.badge.repeat(2);
  return (
    <div className="absolute left-1/2 top-0 z-20 -translate-x-1/2 -translate-y-1/2">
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
    </div>
  );
}

export function Hero() {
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

        <div className="relative mx-auto mt-12 max-w-[1240px] pb-28 sm:mt-16 sm:pb-32">
          <Badge />
          {/* Photo with concave top/bottom */}
          <div className="relative overflow-hidden rounded-[8px]">
            <Link
              href="/login"
              className="group relative block h-[420px] sm:h-[520px] md:h-[620px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-black"
              aria-label="Mulai mencoba TitikMulai"
            >
              <Image
                src="/images/hero.svg"
                alt="Ilustrasi area kota Bogor sebagai konteks analisis lokasi"
                fill
                priority
                className="object-cover transition-transform duration-500 group-hover:scale-[1.02]"
              />
              <div className="absolute inset-0 bg-gradient-to-b from-black/10 via-transparent to-black/20" />
              <div className="absolute inset-0 flex items-center justify-center bg-black/0 transition-colors duration-300 group-hover:bg-black/60 group-focus-visible:bg-black/60">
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

          {/* Form card */}
          {/* <div className="absolute bottom-0 left-1/2 z-20 w-[calc(100%-2rem)] max-w-[980px] -translate-x-1/2 translate-y-6">
            <div className="rounded-[24px] bg-white p-5 shadow-[0_8px_30px_rgba(0,0,0,0.06)] sm:p-7">
              <div className="grid gap-5 md:grid-cols-2">
                <label className="block">
                  <span className="mb-2 flex items-center gap-3 text-sm font-medium text-black">
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#F6E7A8] text-black/80">
                      <Store size={18} />
                    </span>
                    {briefFormFields.brief.label}
                  </span>
                  <input
                    type="text"
                    placeholder={briefFormFields.brief.placeholder}
                    className="w-full rounded-full border border-black/10 bg-cream/40 px-5 py-3.5 text-sm text-black outline-none placeholder:text-black/35 focus:border-black/30"
                  />
                </label>

                <label className="block">
                  <span className="mb-2 flex items-center gap-3 text-sm font-medium text-black">
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#D9E8F5] text-black/80">
                      <Users size={18} />
                    </span>
                    {briefFormFields.jenisUsaha.label}
                  </span>
                  <select className="w-full appearance-none rounded-full border border-black/10 bg-cream/40 px-5 py-3.5 text-sm text-black outline-none focus:border-black/30">
                    {briefFormFields.jenisUsaha.options.map((opt) => (
                      <option key={opt} value={opt}>{opt}</option>
                    ))}
                  </select>
                </label>

                <label className="block">
                  <span className="mb-2 flex items-center gap-3 text-sm font-medium text-black">
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#E8DDF3] text-black/80">
                      <Wallet size={18} />
                    </span>
                    {briefFormFields.modal.label}
                  </span>
                  <input
                    type="text"
                    placeholder={briefFormFields.modal.placeholder}
                    className="w-full rounded-full border border-black/10 bg-cream/40 px-5 py-3.5 text-sm text-black outline-none placeholder:text-black/35 focus:border-black/30"
                  />
                </label>

                <label className="block">
                  <span className="mb-2 flex items-center gap-3 text-sm font-medium text-black">
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#DCEFE3] text-black/80">
                      <MapPin size={18} />
                    </span>
                    {briefFormFields.lokasi.label}
                  </span>
                  <input
                    type="text"
                    placeholder={briefFormFields.lokasi.placeholder}
                    className="w-full rounded-full border border-black/10 bg-cream/40 px-5 py-3.5 text-sm text-black outline-none placeholder:text-black/35 focus:border-black/30"
                  />
                </label>
              </div>

              <button
                type="button"
                className="mt-6 w-full rounded-full bg-black px-6 py-4 text-sm font-medium tracking-wide text-white transition hover:bg-black/85"
              >
                {heroContent.cta}
              </button>
              <p className="mt-3 text-center text-xs text-muted">{heroContent.note}</p>
            </div>
          </div> */}
        </div>
      </div>
    </section>
  );
}
