import type { Metadata } from "next";
import Link from "next/link";
import { AudioWave } from "./AudioWave";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = {
  title: "Masuk — TitikMulai",
  description:
    "Masuk untuk melanjutkan analisis lokasi usaha F&B di Kota Bogor. Semua fitur tetap bisa dipakai tanpa login.",
};

export default function LoginPage() {
  return (
    <div className="min-h-screen bg-cream p-[10px] text-black">
      <div className="relative flex min-h-[calc(100vh-20px)] flex-col overflow-hidden rounded-[28px] bg-[#FAF9F5]">
        {/* Gelombang dekoratif mengalir (tengah halaman, belakang konten) */}
        <div
          className="pointer-events-none absolute inset-x-0 top-[32%] z-0 h-[52%] -translate-y-1/2 overflow-hidden sm:top-[34%] sm:h-[58%] lg:top-[36%] lg:h-[64%]"
          aria-hidden="true"
        >
          <div
            className="h-full w-[200%]"
            style={{ animation: "tm-flow-left 26s linear infinite" }}
          >
            <AudioWave className="h-full w-full" />
          </div>
        </div>

        {/* Konten */}
        <main className="relative z-10 mx-auto flex w-full max-w-[1320px] flex-1 flex-col px-5 pb-8 pt-10 sm:px-8 lg:flex-row lg:items-end lg:justify-between lg:gap-10 lg:px-10 lg:pb-14 lg:pt-14">
          {/* Teks kiri/bawah */}
          <div className="max-w-[640px] pb-2 lg:pb-6">
            <p className="text-[28px] font-light leading-[1.15] tracking-[-0.02em] text-black sm:text-[34px] lg:text-[40px]">
              Temukan titik terbaik
            </p>
            <h1 className="mt-1 font-serif text-[34px] font-normal leading-[1.1] tracking-tight text-black sm:text-[42px] lg:text-[52px]">
              untuk memulai usahamu
              <span
                className="ml-3 inline-flex items-center align-middle"
                aria-hidden="true"
              >
                <span className="-ml-0 inline-block h-[10px] w-[10px] rounded-full bg-orange" />
                <span className="-ml-[5px] inline-block h-[10px] w-[10px] rounded-full bg-orange/70" />
                <span className="-ml-[5px] inline-block h-[10px] w-[10px] rounded-full bg-blue-start/60" />
                <span className="-ml-[5px] inline-block h-[10px] w-[10px] rounded-full bg-blue-start/35" />
              </span>
            </h1>
            <p className="mt-5 max-w-[520px] text-[16px] leading-7 text-muted sm:text-[18px]">
              Cek kecocokan lokasi usaha F&amp;B di Kota Bogor.
            </p>

            <div className="mt-10 sm:mt-14">
              <p className="text-[12px] font-medium tracking-[0.08em] text-muted uppercase">
                Ingin tahu lebih?
              </p>
              <Link
                href="/#cara-kerja"
                className="mt-2 inline-flex items-center gap-2 border-b border-black pb-0.5 text-[15px] font-medium text-black transition-colors hover:text-blue-start hover:border-blue-start focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-black"
              >
                Pelajari caranya
                <span aria-hidden="true">→</span>
              </Link>
            </div>
          </div>

          {/* Kartu login */}
          <div className="mt-10 w-full lg:mt-0 lg:w-[390px] lg:flex-none">
            <div className="mx-auto w-full max-w-[390px] rounded-[24px] bg-white p-7 shadow-[0_8px_30px_rgba(1,1,1,0.06),0_1px_2px_rgba(1,1,1,0.04)] sm:p-8 lg:mx-0">
              <div className="mb-8">
                <h2 className="text-[28px] font-semibold leading-[1.2] tracking-[-0.02em] text-black">
                  Masuk untuk lanjut
                  <span
                    className="ml-1 inline-block h-[7px] w-[7px] translate-y-[-10px] rounded-full bg-orange"
                    aria-hidden="true"
                  />
                </h2>
              </div>

              <LoginForm />
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
