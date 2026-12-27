import Link from "next/link";
import { ArrowRight, FileText, LayoutDashboard } from "lucide-react";
import { waktuRelatif, type ItemRiwayat } from "@/lib/penyimpanan";

type Props = {
  item: ItemRiwayat;
};

export function KartuRiwayatLaporan({ item }: Props) {
  const detailHref = `/dashboard/laporan/${item.id}`;
  const dashboardHref = `/dashboard?sesi=${item.id}`;

  return (
    <article className="group flex h-full flex-col rounded-[16px] border border-[#ECECEA] bg-white p-5 shadow-[0_2px_8px_rgba(0,0,0,0.04)] transition hover:border-[#DCDCD9] hover:shadow-[0_4px_14px_rgba(0,0,0,0.06)]">
      <div className="flex items-start justify-between gap-3">
        <div className="flex h-11 w-11 flex-none items-center justify-center rounded-[12px] bg-[#FFF3E8] text-[#C96A1A]">
          <FileText size={20} aria-hidden="true" />
        </div>
        <span className="inline-flex items-center rounded-full border border-[#ECECEA] bg-[#F7F7F6] px-2.5 py-1 text-[10px] font-medium tracking-[0.02em] text-[#6B6B68]">
          Laporan analisa
        </span>
      </div>

      <Link
        href={detailHref}
        className="mt-4 block rounded-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
      >
        <h2 className="text-[16px] font-semibold leading-6 text-[#1A1A1A] group-hover:text-black">
          {item.nama}
        </h2>
        <p className="mt-1.5 text-[12px] text-[#8C8C88]">
          Dibuat {waktuRelatif(item.dibuat).toLowerCase()}
        </p>
        <p className="mt-3 text-[13px] leading-6 text-[#5C5C59]">
          Lihat ringkasan skor, kontribusi faktor, alternatif lokasi, dan
          estimasi omzet.
        </p>
      </Link>

      <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-[#F0F0EE] pt-4">
        <Link
          href={detailHref}
          className="inline-flex items-center gap-2 rounded-full bg-[#F5821F] px-4 py-2 text-[12px] font-medium text-white transition hover:bg-[#E47518] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
        >
          Lihat laporan
          <ArrowRight size={14} aria-hidden="true" />
        </Link>
        <Link
          href={dashboardHref}
          className="inline-flex items-center gap-2 rounded-full border border-[#DCDCD9] px-4 py-2 text-[12px] font-medium text-[#1A1A1A] transition hover:bg-[#F7F7F6] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
        >
          <LayoutDashboard size={14} aria-hidden="true" />
          Buka di dashboard
        </Link>
      </div>
    </article>
  );
}
