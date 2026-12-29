import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { AudioWave } from "./AudioWave";
import { KujangShader } from "./KujangShader";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = {
  title: "Masuk — TitikMulai",
  description:
    "Masuk untuk melanjutkan analisis lokasi usaha F&B di Kota Bogor. Semua fitur tetap bisa dipakai tanpa login.",
};

export default function LoginPage() {
  return (
    <div className="min-h-screen bg-cream p-[8px] text-black sm:p-[10px]">
      <div className="relative flex min-h-[calc(100vh-16px)] flex-col overflow-hidden rounded-[22px] bg-[#FAF9F5] sm:min-h-[calc(100vh-20px)] sm:rounded-[28px]">
        {/* Header logo aplikasi */}
        <header className="relative z-30 mx-auto flex w-full max-w-[1320px] items-center justify-between px-5 pt-5 sm:px-8 sm:pt-7 lg:px-10 xl:px-12">
          <Link
            href="/"
            className="inline-flex items-center gap-2.5 rounded-xl text-[#1A242E] transition hover:opacity-80 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1E3F5B]"
          >
            <Image
              src="/logo.png"
              alt="Logo TitikMulai"
              width={40}
              height={40}
              priority
              className="h-9 w-9 object-contain sm:h-10 sm:w-10"
            />
            <span className="font-serif text-[23px] leading-none tracking-tight sm:text-[25px]">
              TitikMulai
            </span>
          </Link>
        </header>

        {/* Ilustrasi Tugu Kujang Bogor + gelombang mengalir di belakangnya */}
        <div
          className="pointer-events-none absolute inset-x-0 top-0 z-0 h-[250px] overflow-hidden sm:h-[310px] md:h-[360px] lg:h-[clamp(380px,62vh,580px)]"
          aria-hidden="true"
          style={{
            animation:
              "tm-login-fade-in 1.1s cubic-bezier(0.22, 1, 0.36, 1) both",
          }}
        >
          {/* Satu set pita gelombang mengalir mulus di belakang tugu */}
          <AudioWave className="absolute inset-0 z-0 h-full w-full" />

          {/* Tugu Kujang bersih dengan latar transparan (pilar tetap solid & putih) */}
          <div className="relative z-10 h-full w-full">
            <KujangShader src="/images/tugu-kujang-clean.jpg" />
          </div>

          {/* Awan tipis bergerak pelan */}
          <svg
            viewBox="0 0 180 48"
            fill="none"
            className="absolute left-[10%] top-[14%] z-20 w-24 opacity-40 sm:w-32 lg:left-[18%] lg:w-40"
            style={{ animation: "tm-cloud-drift 18s ease-in-out infinite" }}
          >
            <path
              d="M12 38C12 29 21 22 33 22C38 12 52 6 68 8C83 10 95 19 98 30C106 27 118 28 126 33C133 30 144 31 151 38H12Z"
              fill="#F4DDD0"
            />
          </svg>

          {/* Burung melayang ringan (CSS transform only) */}
          <svg
            viewBox="0 0 28 12"
            fill="none"
            className="absolute left-[18%] top-[20%] w-4 text-[#3B4248] sm:w-5 lg:left-[26%]"
            style={{ animation: "tm-bird-glide 22s linear infinite" }}
          >
            <path
              d="M1 9C5 4 10 4 14 9C18 4 23 4 27 9"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
          </svg>
          <svg
            viewBox="0 0 28 12"
            fill="none"
            className="absolute left-[22%] top-[24%] w-3 text-[#3B4248] sm:w-3.5 lg:left-[30%]"
            style={{ animation: "tm-bird-glide 22s linear 1.8s infinite" }}
          >
            <path
              d="M1 9C5 4 10 4 14 9C18 4 23 4 27 9"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
          </svg>
          <svg
            viewBox="0 0 28 12"
            fill="none"
            className="hidden sm:block absolute right-[20%] top-[22%] w-3.5 text-[#3B4248] lg:right-[36%]"
            style={{
              animation: "tm-bird-glide-slow 26s linear 3s infinite",
            }}
          >
            <path
              d="M1 9C5 4 10 4 14 9C18 4 23 4 27 9"
              stroke="currentColor"
              strokeWidth="1.4"
              strokeLinecap="round"
            />
          </svg>

          <div className="absolute inset-x-0 bottom-0 z-20 h-20 bg-gradient-to-t from-[#FAF9F5] via-[#FAF9F5]/80 to-transparent sm:h-24 lg:h-28" />
        </div>

        {/* Konten */}
        <main className="relative z-10 mx-auto flex w-full max-w-[1320px] flex-1 flex-col justify-between px-5 pb-8 pt-[208px] sm:px-8 sm:pt-[264px] md:pt-[312px] lg:flex-row lg:items-end lg:justify-between lg:gap-10 lg:px-10 lg:pb-12 lg:pt-8 xl:px-12 xl:pb-14">
          {/* Teks kiri/bawah */}
          <div className="max-w-[640px] pb-2 lg:pb-5">
            <div
              style={{
                animation:
                  "tm-login-rise 0.8s cubic-bezier(0.22, 1, 0.36, 1) 0.12s both",
              }}
            >
              <p className="text-[26px] font-light leading-[1.15] tracking-[-0.02em] text-[#1A242E] sm:text-[32px] lg:text-[clamp(30px,3vw,42px)]">
                Temukan titik terbaik
              </p>
              <h1 className="mt-1 font-serif text-[32px] font-normal leading-[1.08] tracking-tight text-[#111A22] sm:text-[42px] lg:text-[clamp(38px,3.8vw,54px)]">
                untuk memulai usahamu
              </h1>
              <p className="mt-3 max-w-[500px] text-[15px] leading-6 text-[#3D4650] sm:mt-4 sm:text-[16px] sm:leading-7 lg:text-[17px]">
                Cek kecocokan lokasi usaha F&amp;B di Kota Bogor.
              </p>
            </div>

            <div
              className="mt-7 sm:mt-10 lg:mt-12"
              style={{
                animation:
                  "tm-login-rise 0.8s cubic-bezier(0.22, 1, 0.36, 1) 0.24s both",
              }}
            >
              <p className="text-[11px] font-semibold tracking-[0.09em] text-[#4A5560] uppercase sm:text-[12px]">
                Ingin tahu lebih?
              </p>
              <Link
                href="/#cara-kerja"
                className="mt-1.5 inline-flex items-center gap-2 border-b-[1.5px] border-[#153E5C] pb-0.5 text-[14px] font-semibold text-[#153E5C] transition-colors hover:border-[#C95724] hover:text-[#C95724] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#153E5C] sm:mt-2 sm:text-[15px]"
              >
                Pelajari caranya
                <span aria-hidden="true">→</span>
              </Link>
            </div>
          </div>

          {/* Kartu login */}
          <div
            className="mt-8 w-full lg:mb-2 lg:mt-0 lg:w-[390px] lg:flex-none xl:w-[410px]"
            style={{
              animation:
                "tm-login-rise 0.9s cubic-bezier(0.22, 1, 0.36, 1) 0.2s both",
            }}
          >
            <div className="mx-auto w-full max-w-[410px] rounded-[24px] border border-[#153E5C]/15 bg-white/96 p-6 shadow-[0_18px_46px_rgba(21,62,92,0.13),0_1px_3px_rgba(21,62,92,0.06)] backdrop-blur-[2px] sm:p-8 lg:mx-0">
              <div className="mb-6">
                <h2 className="text-[24px] font-semibold leading-[1.2] tracking-[-0.02em] text-[#111A22] sm:text-[26px]">
                  Masuk ke TitikMulai
                </h2>
                <p className="mt-1.5 text-[14px] leading-5 text-[#47525C]">
                  Gunakan akun demo, atau langsung coba tanpa masuk.
                </p>
              </div>

              <LoginForm />
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
