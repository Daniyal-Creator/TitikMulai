import {
  createHasilPesan,
  createRencanaPesan,
  contohTitikTidakLayak,
} from "./analisis-mock";
import type {
  SesiAnalisis,
  StatusSesi,
  TitikKoordinat,
} from "./analisis-types";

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

export function isTitikTidakLayak(titik: TitikKoordinat): boolean {
  // Contoh data: titik dekat area sungai contoh dianggap tidak layak.
  const dLat = Math.abs(titik.lat - contohTitikTidakLayak.lat);
  const dLon = Math.abs(titik.lon - contohTitikTidakLayak.lon);
  return dLat < 0.0025 && dLon < 0.0025;
}

export function applyBrief(
  sesi: SesiAnalisis,
  brief: string,
  titik: TitikKoordinat,
): SesiAnalisis {
  const jenisUsaha = /kedai|makan|warung/i.test(brief)
    ? "kedai_makanan"
    : "coffee_shop";
  return {
    ...sesi,
    brief,
    jenisUsaha,
    titik,
    status: "menunggu_rencana",
    nama:
      jenisUsaha === "coffee_shop"
        ? "Coffee shop - analisis"
        : "Kedai makanan - analisis",
    pesan: createRencanaPesan(brief),
    log: [],
  };
}

export function withHasilPesan(sesi: SesiAnalisis): SesiAnalisis {
  const sudahAda = sesi.pesan.some((p) => p.id === "p-3");
  if (sudahAda) return sesi;
  return { ...sesi, pesan: [...sesi.pesan, createHasilPesan()] };
}
