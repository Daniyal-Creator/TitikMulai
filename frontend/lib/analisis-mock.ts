import type { SesiAnalisis } from "./analisis-types";

export const CONTOH_BRIEF =
  "Buka coffee shop, modal 150 juta, target mahasiswa.";

export const CONTOH_RIWAYAT_SESI = [
  { id: "sesi-demo-1", nama: "Coffee shop - Pajajaran", waktu: "Hari ini" },
  { id: "sesi-demo-2", nama: "Kedai makan - Taman Sari", waktu: "Kemarin" },
];

export function createInitialSesi(): SesiAnalisis {
  return {
    id: "sesi-baru",
    nama: "Analisis baru",
    status: "belum_ada",
    brief: "",
    log: [],
    pesan: [],
    contohData: false,
  };
}
