"use client";

import Image from "next/image";
import Link from "next/link";
import Logo from "@/public/logo.png";
import {
  ChevronLeft,
  ChevronRight,
  FileText,
  Home,
  LogIn,
  LogOut,
  PlusCircle,
  User,
} from "lucide-react";
import {
  keluarAkun,
  useAkun,
  waktuRelatif,
  type ItemRiwayat,
} from "@/lib/penyimpanan";

type SidebarAnalisisProps = {
  collapsed: boolean;
  onToggle: () => void;
  active: "dashboard" | "laporan";
  riwayat: ItemRiwayat[];
  /** Mulai dari kosong. Dibutuhkan karena tautannya menuju halaman yang sama. */
  onBaru?: () => void;
  onBuka?: (item: ItemRiwayat) => void;
};

const menu = [
  { key: "beranda", label: "Beranda", href: "/", icon: Home },
  {
    key: "dashboard",
    label: "Analisis baru",
    href: "/dashboard",
    icon: PlusCircle,
  },
  {
    key: "laporan",
    label: "Laporan",
    href: "/dashboard/laporan",
    icon: FileText,
  },
] as const;

export function SidebarAnalisis({
  collapsed,
  onToggle,
  active,
  riwayat,
  onBaru,
  onBuka,
}: SidebarAnalisisProps) {
  const akun = useAkun();
  return (
    <aside
      className={[
        "flex h-full flex-col border-r border-[#ECECEA] bg-white transition-[width] duration-200",
        collapsed ? "w-[72px]" : "w-[240px]",
      ].join(" ")}
      aria-label="Sidebar navigasi"
    >
      <div className="flex h-14 items-center justify-between border-b border-[#ECECEA] px-4">
        <Link
          href="/"
          className="flex items-center gap-2 overflow-hidden rounded-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
          aria-label="TitikMulai beranda"
        >
          <span className="relative flex h-8 w-8 flex-none items-center justify-center overflow-hidden rounded-lg bg-white">
            <Image
              src={Logo}
              alt="Logo TitikMulai"
              fill
              className="object-contain"
              sizes="32px"
            />
          </span>
          {!collapsed && (
            <span className="truncate text-[15px] font-semibold tracking-tight text-[#1A1A1A]">
              TitikMulai
            </span>
          )}
        </Link>
        <button
          type="button"
          onClick={onToggle}
          className="flex h-8 w-8 items-center justify-center rounded-lg text-[#8C8C88] hover:bg-[#F7F7F6] hover:text-[#1A1A1A] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
          aria-label={collapsed ? "Buka sidebar" : "Ciutkan sidebar"}
          aria-expanded={!collapsed}
        >
          {collapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
        </button>
      </div>

      <nav className="px-3 py-4" aria-label="Menu utama">
        <ul className="space-y-1">
          {menu.map((item) => {
            const Icon = item.icon;
            const isActive = item.key === active;
            return (
              <li key={item.key}>
                <Link
                  href={item.href}
                  onClick={item.key === "dashboard" ? onBaru : undefined}
                  className={[
                    "flex items-center gap-3 rounded-[10px] px-3 py-2.5 text-[14px] transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black",
                    isActive
                      ? "bg-[#F7F7F6] font-medium text-[#1A1A1A]"
                      : "text-[#5C5C59] hover:bg-[#F7F7F6] hover:text-[#1A1A1A]",
                  ].join(" ")}
                  title={collapsed ? item.label : undefined}
                  aria-current={isActive ? "page" : undefined}
                >
                  <Icon size={18} className="flex-none" aria-hidden="true" />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {riwayat.length > 0 && (
        <div className="min-h-0 overflow-y-auto border-t border-[#ECECEA] px-3 py-4">
          {!collapsed && (
            <p className="mb-2 px-3 text-[11px] font-medium tracking-[0.08em] text-[#6B6B68] uppercase">
              Terbaru
            </p>
          )}
          <ul className="space-y-1">
            {riwayat.slice(0, 5).map((s) => (
              <li key={s.id}>
                <Link
                  href={`/dashboard?sesi=${s.id}`}
                  onClick={onBuka && (() => onBuka(s))}
                  className="flex w-full items-center gap-3 rounded-[10px] px-3 py-2 text-left text-[13px] text-[#5C5C59] hover:bg-[#F7F7F6] hover:text-[#1A1A1A] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
                  title={s.nama}
                >
                  <span className="flex h-7 w-7 flex-none items-center justify-center rounded-md bg-[#F2F0E9] text-[11px] text-[#6B6B68]">
                    {s.nama.slice(0, 1)}
                  </span>
                  {!collapsed && (
                    <span className="min-w-0">
                      <span className="block truncate text-[#1A1A1A]">
                        {s.nama}
                      </span>
                      <span className="block truncate text-[11px] text-[#6B6B68]">
                        {waktuRelatif(s.dibuat)}
                      </span>
                    </span>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="mt-auto flex items-center justify-between gap-2 border-t border-[#ECECEA] p-3">
        <p
          className="flex min-w-0 items-center gap-3 px-3 py-2.5 text-[14px] text-[#5C5C59]"
          title={collapsed ? (akun?.nama ?? "Tamu") : undefined}
        >
          <User size={18} className="flex-none" aria-hidden="true" />
          {!collapsed && (
            <span className="truncate">{akun?.nama ?? "Tamu"}</span>
          )}
        </p>
        {akun ? (
          <button
            type="button"
            onClick={keluarAkun}
            className="flex flex-none items-center justify-center rounded-[10px] p-2.5 text-[#5C5C59] hover:bg-[#F7F7F6] hover:text-[#1A1A1A] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
            title="Keluar"
            aria-label="Keluar"
          >
            <LogOut size={18} aria-hidden="true" />
          </button>
        ) : (
          <Link
            href="/login"
            className="flex flex-none items-center justify-center rounded-[10px] p-2.5 text-[#5C5C59] hover:bg-[#F7F7F6] hover:text-[#1A1A1A] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
            title="Masuk (opsional)"
            aria-label="Masuk"
          >
            <LogIn size={18} aria-hidden="true" />
          </Link>
        )}
      </div>
    </aside>
  );
}
