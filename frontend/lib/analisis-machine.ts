import { createHasilPesan, createRencanaPesan } from "./analisis-mock";
import type { PesanAgen, SesiAnalisis, StatusSesi } from "./analisis-types";
import type { SesiBaru } from "./api";

export function labelStatus(status: StatusSesi): string {
  const map: Record<StatusSesi, string> = {
    belum_ada: "Belum mulai",
    menyusun_rencana: "Menyusun rencana",
    menunggu_rencana: "Menunggu persetujuan rencana",
    menganalisis: "Sedang menganalisis",
    menunggu_asumsi: "Menunggu persetujuan asumsi",
    membuat_laporan: "Membuat laporan",
    menunggu_aksi: "Menunggu persetujuan aksi",
    mengirim: "Mengirim",
    selesai: "Selesai",
    gagal: "Gagal",
  };
  return map[status];
}

export function statusTone(
  status: StatusSesi,
): "netral" | "proses" | "siap" | "selesai" | "gagal" {
  if (status === "gagal") return "gagal";
  if (status === "selesai") return "selesai";
  if (
    status === "menunggu_rencana" ||
    status === "menunggu_asumsi" ||
    status === "menunggu_aksi"
  )
    return "siap";
  if (status === "belum_ada") return "netral";
  return "proses";
}

export function formatSkor(skor: number): string {
  return `${skor}/100`;
}

export function formatRupiah(value: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value);
}

export function formatAngka(value: number): string {
  return new Intl.NumberFormat("id-ID").format(value);
}

export function jamSekarang(): string {
  return new Intl.DateTimeFormat("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date());
}

export function tambahPesan(
  sesi: SesiAnalisis,
  pesan: Omit<PesanAgen, "id" | "waktu">,
): SesiAnalisis {
  return {
    ...sesi,
    pesan: [
      ...sesi.pesan,
      { ...pesan, id: crypto.randomUUID(), waktu: jamSekarang() },
    ],
  };
}

const NAMA_JENIS = {
  coffee_shop: "Coffee shop",
  kedai_makanan: "Kedai makanan",
} as const;

/** Isi sesi di layar dari sesi yang baru dibuat server. */
export function mulaiSesi(
  sesi: SesiAnalisis,
  brief: string,
  baru: SesiBaru,
): SesiAnalisis {
  return {
    ...sesi,
    id: baru.id,
    brief,
    jenisUsaha: baru.brief.jenis_usaha,
    titik: baru.titik,
    status: "menunggu_rencana",
    nama: `${NAMA_JENIS[baru.brief.jenis_usaha]} - ${baru.titik.nama}`,
    pesan: [...sesi.pesan, createRencanaPesan(brief)[1]],
    log: [],
  };
}

export function withHasilPesan(sesi: SesiAnalisis): SesiAnalisis {
  const sudahAda = sesi.pesan.some((p) => p.id === "p-3");
  if (sudahAda) return sesi;
  return { ...sesi, pesan: [...sesi.pesan, createHasilPesan()] };
}
