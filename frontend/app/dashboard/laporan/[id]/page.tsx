"use client";

import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { AlertCircle, ArrowLeft, FileClock, LoaderCircle } from "lucide-react";
import { LaporanAnalisa } from "@/components/dashboard/LaporanAnalisa";
import { createInitialSesi } from "@/lib/analisis-mock";
import { dariServer } from "@/lib/analisis-machine";
import { GalatApi, lihatSesi, type SesiServer } from "@/lib/api";
import { bacaRiwayat, hapusRiwayat, type ItemRiwayat } from "@/lib/penyimpanan";
import type { SesiAnalisis } from "@/lib/analisis-types";

type Muat =
  | { status: "loading" }
  | { status: "tanpa_lokal" }
  | { status: "tidak_ditemukan" }
  | { status: "belum_siap"; sesi: SesiAnalisis; dibuat: string }
  | { status: "error"; pesan: string }
  | {
      status: "siap";
      sesi: SesiAnalisis;
      dibuat: string;
      penjelasan: string;
      catatan: string[];
    };

function ambilId(raw: string | string[] | undefined): string | null {
  if (typeof raw === "string" && raw) return raw;
  if (Array.isArray(raw) && typeof raw[0] === "string" && raw[0]) return raw[0];
  return null;
}

function pesanError(galat: unknown) {
  if (galat instanceof GalatApi) return galat.message;
  return "Laporan tidak bisa dimuat. Coba lagi beberapa saat lagi.";
}

function adalahTidakDitemukan(galat: unknown) {
  return (
    galat instanceof GalatApi &&
    (galat.kode === "SESI_TIDAK_ADA" || galat.kode === "TIDAK_DITEMUKAN")
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-[#F7F7F6] p-4 text-[#1A1A1A] sm:p-6">
      <div className="mx-auto max-w-6xl">{children}</div>
    </div>
  );
}

function LoadingLaporan() {
  return (
    <Shell>
      <div className="mx-auto max-w-2xl rounded-[16px] border border-[#ECECEA] bg-white p-8 shadow-[0_2px_10px_rgba(0,0,0,0.04)]">
        <div className="flex items-center gap-3 text-[#5C5C59]">
          <LoaderCircle size={20} className="animate-spin" aria-hidden="true" />
          <p role="status" className="text-[14px]">
            Memuat laporan...
          </p>
        </div>
        <div className="mt-6 space-y-3">
          <div className="h-4 w-40 animate-pulse rounded bg-[#F0F0EE]" />
          <div className="h-8 w-72 max-w-full animate-pulse rounded bg-[#F0F0EE]" />
          <div className="h-24 w-full animate-pulse rounded-[12px] bg-[#F7F7F6]" />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="h-32 animate-pulse rounded-[12px] bg-[#F7F7F6]" />
            <div className="h-32 animate-pulse rounded-[12px] bg-[#F7F7F6]" />
          </div>
        </div>
      </div>
    </Shell>
  );
}

function KartuState({
  icon,
  judul,
  isi,
  aksi,
}: {
  icon: React.ReactNode;
  judul: string;
  isi: string;
  aksi: React.ReactNode;
}) {
  return (
    <div className="mx-auto max-w-2xl rounded-[16px] border border-[#ECECEA] bg-white p-6 shadow-[0_2px_10px_rgba(0,0,0,0.04)] sm:p-8">
      <div className="flex h-12 w-12 items-center justify-center rounded-[12px] bg-[#F7F7F6] text-[#6B6B68]">
        {icon}
      </div>
      <h1 className="mt-5 text-[24px] font-semibold tracking-tight text-[#1A1A1A]">
        {judul}
      </h1>
      <p className="mt-3 text-[14px] leading-7 text-[#5C5C59]">{isi}</p>
      <div className="mt-6 flex flex-wrap gap-2">{aksi}</div>
    </div>
  );
}

function DetailLaporanContent() {
  const params = useParams<{ id?: string | string[] }>();
  const id = ambilId(params?.id);
  const [muat, setMuat] = useState<Muat>({ status: "loading" });
  const [coba, setCoba] = useState(0);

  useEffect(() => {
    let batal = false;

    async function jalankan() {
      if (!id) {
        if (!batal) setMuat({ status: "tanpa_lokal" });
        return;
      }

      const item: ItemRiwayat | undefined = bacaRiwayat().find(
        (r) => r.id === id,
      );
      if (!item) {
        if (!batal) setMuat({ status: "tanpa_lokal" });
        return;
      }

      if (!batal) setMuat({ status: "loading" });

      try {
        const server: SesiServer = await lihatSesi({
          id: item.id,
          token: item.token,
        });
        if (batal) return;

        const sesi = dariServer(createInitialSesi(), server);
        if (!server.hasil || sesi.skor == null) {
          setMuat({ status: "belum_siap", sesi, dibuat: server.dibuat });
          return;
        }

        setMuat({
          status: "siap",
          sesi,
          dibuat: server.dibuat,
          penjelasan: server.hasil.penjelasan ?? "",
          catatan: Array.isArray(server.hasil.catatan)
            ? server.hasil.catatan
            : [],
        });
      } catch (galat) {
        if (batal) return;
        if (adalahTidakDitemukan(galat)) {
          hapusRiwayat(item.id);
          setMuat({ status: "tidak_ditemukan" });
          return;
        }
        setMuat({ status: "error", pesan: pesanError(galat) });
      }
    }

    void jalankan();
    return () => {
      batal = true;
    };
  }, [id, coba]);

  if (muat.status === "loading") {
    return <LoadingLaporan />;
  }

  if (muat.status === "tanpa_lokal") {
    return (
      <Shell>
        <KartuState
          icon={<AlertCircle size={22} aria-hidden="true" />}
          judul="Laporan tidak ditemukan di perangkat ini"
          isi="Riwayat laporan ini tidak ada di browser ini. Laporan mungkin dibuat di perangkat lain, atau riwayat browser sudah dihapus."
          aksi={
            <Link
              href="/dashboard/laporan"
              className="inline-flex items-center gap-2 rounded-full bg-[#F5821F] px-4 py-2.5 text-[13px] font-medium text-white transition hover:bg-[#E47518] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
            >
              <ArrowLeft size={14} aria-hidden="true" />
              Kembali ke daftar laporan
            </Link>
          }
        />
      </Shell>
    );
  }

  if (muat.status === "tidak_ditemukan") {
    return (
      <Shell>
        <KartuState
          icon={<AlertCircle size={22} aria-hidden="true" />}
          judul="Laporan tidak ditemukan"
          isi="Sesi analisis ini sudah tidak tersimpan di server. Riwayat lokalnya sudah dibersihkan agar tidak nyangkut."
          aksi={
            <Link
              href="/dashboard/laporan"
              className="inline-flex items-center gap-2 rounded-full bg-[#F5821F] px-4 py-2.5 text-[13px] font-medium text-white transition hover:bg-[#E47518] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
            >
              <ArrowLeft size={14} aria-hidden="true" />
              Kembali ke daftar laporan
            </Link>
          }
        />
      </Shell>
    );
  }

  if (muat.status === "error") {
    return (
      <Shell>
        <KartuState
          icon={<AlertCircle size={22} aria-hidden="true" />}
          judul="Laporan tidak bisa dimuat"
          isi={muat.pesan}
          aksi={
            <>
              <button
                type="button"
                onClick={() => setCoba((n) => n + 1)}
                className="inline-flex items-center gap-2 rounded-full bg-[#F5821F] px-4 py-2.5 text-[13px] font-medium text-white transition hover:bg-[#E47518] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
              >
                Coba lagi
              </button>
              <Link
                href="/dashboard/laporan"
                className="inline-flex items-center gap-2 rounded-full border border-[#DCDCD9] bg-white px-4 py-2.5 text-[13px] font-medium text-[#1A1A1A] transition hover:bg-[#F7F7F6] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
              >
                Kembali ke daftar laporan
              </Link>
            </>
          }
        />
      </Shell>
    );
  }

  if (muat.status === "belum_siap") {
    return (
      <Shell>
        <KartuState
          icon={<FileClock size={22} aria-hidden="true" />}
          judul="Laporan belum siap"
          isi="Analisis ini belum memiliki hasil skor yang bisa ditampilkan sebagai laporan. Lanjutkan atau selesaikan analisisnya di dashboard."
          aksi={
            <>
              <Link
                href={`/dashboard?sesi=${id ?? ""}`}
                className="inline-flex items-center gap-2 rounded-full bg-[#F5821F] px-4 py-2.5 text-[13px] font-medium text-white transition hover:bg-[#E47518] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
              >
                Lanjutkan di dashboard
              </Link>
              <Link
                href="/dashboard/laporan"
                className="inline-flex items-center gap-2 rounded-full border border-[#DCDCD9] bg-white px-4 py-2.5 text-[13px] font-medium text-[#1A1A1A] transition hover:bg-[#F7F7F6] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
              >
                Kembali ke daftar laporan
              </Link>
            </>
          }
        />
      </Shell>
    );
  }

  return (
    <Shell>
      <LaporanAnalisa
        sesi={muat.sesi}
        id={id ?? muat.sesi.id}
        dibuat={muat.dibuat}
        penjelasan={muat.penjelasan}
        catatan={muat.catatan}
      />
    </Shell>
  );
}

export default function DetailLaporanPage() {
  return (
    <Suspense fallback={<LoadingLaporan />}>
      <DetailLaporanContent />
    </Suspense>
  );
}
