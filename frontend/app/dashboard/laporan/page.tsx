import Link from "next/link";
import { FileText } from "lucide-react";

export default function LaporanPlaceholderPage() {
  return (
    <div className="min-h-screen bg-[#F7F7F6] p-6 text-[#1A1A1A]">
      <div className="mx-auto max-w-2xl rounded-[16px] border border-[#ECECEA] bg-white p-8 shadow-[0_2px_10px_rgba(0,0,0,0.04)]">
        <div className="flex h-12 w-12 items-center justify-center rounded-[12px] bg-[#F7F7F6] text-[#8C8C88]">
          <FileText size={22} aria-hidden="true" />
        </div>
        <p className="mt-5 text-[11px] font-medium tracking-[0.08em] text-[#8C8C88] uppercase">
          Laporan
        </p>
        <h1 className="mt-2 text-[28px] font-semibold tracking-tight text-[#1A1A1A]">
          Placeholder laporan
        </h1>
        <p className="mt-3 text-[14px] leading-7 text-[#5C5C59]">
          Halaman ini disiapkan sebagai placeholder. Daftar dan detail Laporan
          Lokasi akan ditampilkan di sini saat alur backend dan penyimpanan
          laporan sudah terhubung.
        </p>
        <p className="mt-3 text-[13px] text-[#8C8C88]">
          Contoh data / belum ada data nyata.
        </p>
        <Link
          href="/dashboard"
          className="mt-6 inline-flex items-center rounded-full bg-[#F5821F] px-4 py-2.5 text-[13px] font-medium text-white hover:bg-[#E47518] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
        >
          Kembali ke Analisis
        </Link>
      </div>
    </div>
  );
}
