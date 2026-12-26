import type { SesiAnalisis } from "./analisis-types";

export const CONTOH_BRIEF =
  "Buka coffee shop, modal 150 juta, target mahasiswa.";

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
