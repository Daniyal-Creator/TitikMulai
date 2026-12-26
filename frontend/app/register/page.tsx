import type { Metadata } from "next";
import { cacheLife } from "next/cache";
import Link from "next/link";
import { AudioWave } from "./AudioWave";
import { RegisterForm } from "./RegisterForm";

export const metadata: Metadata = {
  title: "Daftar — TitikMulai",
  description:
    "Buat akun untuk melanjutkan analisis lokasi usaha F&B di Kota Bogor. Semua fitur tetap bisa dipakai tanpa login.",
};

async function getTahunHakCipta() {
  "use cache";
  cacheLife("max");
  return new Date().getFullYear();
}

export default async function RegisterPage() {
  const tahun = await getTahunHakCipta();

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
        <main className="relative z-10 mx-auto flex w-full max-w-[1320px] flex-1 flex-col px-5 pb-10 pt-7 sm:px-8 sm:pb-12 sm:pt-9">
          <Link
            href="/"
            className="inline-flex w-fit items-center gap-2.5 rounded-md text-sm font-medium tracking-tight text-black/85 transition hover:text-black focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-black"
            aria-label="Kembali ke beranda TitikMulai"
          >
            <span className="font-serif text-[18px] leading-none tracking-tight">
              TitikMulai
            </span>
          </Link>

          <div className="mt-14 flex flex-1 flex-col items-center justify-center sm:mt-10">
            <div className="mb-10 text-center sm:mb-12">
              <p className="text-[12px] font-medium tracking-[0.16em] text-muted/80 uppercase">
                TitikMulai
              </p>
              <h1 className="mt-3 font-serif text-[42px] leading-[1.05] tracking-tight text-black sm:text-[56px]">
                Buat akun
              </h1>
              <p className="mx-auto mt-4 max-w-[420px] text-[14px] leading-7 text-muted">
                Daftar untuk menyimpan dan melanjutkan analisis lokasi usahamu.
              </p>
            </div>

            <RegisterForm />
          </div>
        </main>

        <footer className="relative z-10 px-5 pb-6 text-center text-[12px] text-muted/70 sm:px-8">
          <p>© {tahun} TitikMulai. Analisis lokasi F&B di Kota Bogor.</p>
        </footer>
      </div>
    </div>
  );
}
