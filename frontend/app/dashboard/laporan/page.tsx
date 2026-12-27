"use client";

import Link from "next/link";
import { FileText, PlusCircle } from "lucide-react";
import { useRiwayat } from "@/lib/penyimpanan";
import { KartuRiwayatLaporan } from "@/components/dashboard/KartuRiwayatLaporan";

export default function LaporanPage() {
  const riwayat = useRiwayat();

  return (
    <div className="min-h-screen bg-[#F7F7F6] p-4 text-[#1A1A1A] sm:p-6">
      <div className="mx-auto max-w-6xl">
        <div className="rounded-[16px] border border-[#ECECEA] bg-white p-6 shadow-[0_2px_10px_rgba(0,0,0,0.04)] sm:p-8">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
            <div className="max-w-2xl">
              <div className="flex h-12 w-12 items-center justify-center rounded-[12px] bg-[#F7F7F6] text-[#6B6B68]">
                <FileText size={22} aria-hidden="true" />
              </div>
              <p className="mt-5 text-[11px] font-medium tracking-[0.08em] text-[#8C8C88] uppercase">
                Riwayat laporan
              </p>
              <h1 className="mt-2 text-[28px] font-semibold tracking-tight text-[#1A1A1A]">
                Analisis tersimpan
              </h1>
              <p className="mt-3 text-[14px] leading-7 text-[#5C5C59]">
                Pilih salah satu analisis untuk melihat laporan lengkap: skor,
                kontribusi faktor, alternatif lokasi, dan estimasi omzet. Daftar
                ini hanya tersimpan di browser ini.
              </p>
            </div>
            <Link
              href="/dashboard"
              className="inline-flex flex-none items-center gap-2 self-start rounded-full bg-[#F5821F] px-4 py-2.5 text-[13px] font-medium text-white transition hover:bg-[#E47518] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
            >
              <PlusCircle size={16} aria-hidden="true" />
              Analisis baru
            </Link>
          </div>

          {riwayat.length === 0 ? (
            <div className="mt-8 rounded-[14px] border border-dashed border-[#DCDCD9] bg-[#FAFAF9] p-6">
              <p className="text-[14px] font-medium text-[#1A1A1A]">
                Belum ada analisis
              </p>
              <p className="mt-2 text-[13px] leading-6 text-[#5C5C59]">
                Mulai dengan memilih titik dan mengirim brief. Setelah analisis
                selesai, laporannya akan muncul di sini.
              </p>
              <Link
                href="/dashboard"
                className="mt-4 inline-flex items-center gap-2 rounded-full border border-[#DCDCD9] bg-white px-4 py-2 text-[12px] font-medium text-[#1A1A1A] transition hover:bg-[#F7F7F6] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
              >
                Mulai analisis
              </Link>
            </div>
          ) : (
            <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {riwayat.map((item) => (
                <KartuRiwayatLaporan key={item.id} item={item} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
