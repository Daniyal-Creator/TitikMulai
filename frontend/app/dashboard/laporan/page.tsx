"use client";

import Link from "next/link";
import { FileText } from "lucide-react";
import { useRiwayat, waktuRelatif } from "@/lib/penyimpanan";

export default function LaporanPage() {
  const riwayat = useRiwayat();
  return (
    <div className="min-h-screen bg-[#F7F7F6] p-4 text-[#1A1A1A] sm:p-6">
      <div className="mx-auto max-w-2xl rounded-[16px] border border-[#ECECEA] bg-white p-6 shadow-[0_2px_10px_rgba(0,0,0,0.04)] sm:p-8">
        <div className="flex h-12 w-12 items-center justify-center rounded-[12px] bg-[#F7F7F6] text-[#6B6B68]">
          <FileText size={22} aria-hidden="true" />
        </div>
        <h1 className="mt-5 text-[28px] font-semibold tracking-tight">
          Analisis tersimpan
        </h1>
        <p className="mt-3 text-[14px] leading-7 text-[#5C5C59]">
          Daftar ini hanya tersimpan di browser ini. Bila data browser dihapus,
          daftarnya ikut hilang.
        </p>

        {riwayat.length === 0 ? (
          <p className="mt-6 rounded-[12px] border border-dashed border-[#DCDCD9] bg-[#FAFAF9] p-4 text-[13px] text-[#5C5C59]">
            Belum ada analisis. Mulai dengan memilih titik dan mengirim brief.
          </p>
        ) : (
          <ul className="mt-6 divide-y divide-[#F0F0EE] rounded-[12px] border border-[#ECECEA]">
            {riwayat.map((s) => (
              <li key={s.id}>
                <Link
                  href={`/dashboard?sesi=${s.id}`}
                  className="flex items-center justify-between gap-4 px-4 py-3 hover:bg-[#FAFAF9] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-black"
                >
                  <span className="min-w-0 truncate text-[14px]">{s.nama}</span>
                  <span className="flex-none text-[12px] text-[#6B6B68]">
                    {waktuRelatif(s.dibuat)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}

        <Link
          href="/dashboard"
          className="mt-6 inline-flex items-center rounded-full bg-[#F5821F] px-4 py-2.5 text-[13px] font-medium text-white hover:bg-[#E47518] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
        >
          Analisis baru
        </Link>
      </div>
    </div>
  );
}
