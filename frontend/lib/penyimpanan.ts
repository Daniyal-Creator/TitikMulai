import { useSyncExternalStore } from "react";
import { z } from "zod";

// Data yang hanya disimpan di browser ini: riwayat, akun demo, dan id acak pengunjung.

const riwayatSchema = z.array(
  z.object({
    id: z.string(),
    token: z.string(),
    nama: z.string(),
    dibuat: z.string(),
  }),
);
const akunSchema = z.object({ token: z.string(), nama: z.string() });

export type ItemRiwayat = z.infer<typeof riwayatSchema>[number];
export type Akun = z.infer<typeof akunSchema>;

const KUNCI = {
  riwayat: "tm-riwayat",
  akun: "tm-akun",
  pengunjung: "tm-pengunjung",
} as const;
const BATAS_RIWAYAT = 20;

// Mode privat atau pengaturan browser bisa menolak localStorage. Aplikasi tetap harus jalan.
function baca(kunci: string): string | null {
  try {
    return localStorage.getItem(kunci);
  } catch {
    return null;
  }
}

const pendengar = new Set<() => void>();

function tulis(kunci: string, isi: string | null) {
  try {
    if (isi === null) localStorage.removeItem(kunci);
    else localStorage.setItem(kunci, isi);
  } catch {
    // Tidak tersimpan, tetapi sesi yang sedang terbuka tidak terganggu.
  }
  pendengar.forEach((beriTahu) => beriTahu());
}

function urai<T>(skema: z.ZodType<T>, teks: string | null): T | null {
  if (!teks) return null;
  try {
    return skema.safeParse(JSON.parse(teks)).data ?? null;
  } catch {
    return null;
  }
}

export const bacaRiwayat = (): ItemRiwayat[] =>
  urai(riwayatSchema, baca(KUNCI.riwayat)) ?? [];

export function simpanRiwayat(item: ItemRiwayat) {
  const lama = bacaRiwayat();
  const sebelumnya = lama.find((r) => r.id === item.id);
  if (sebelumnya?.nama === item.nama) return;
  tulis(
    KUNCI.riwayat,
    JSON.stringify(
      [item, ...lama.filter((r) => r.id !== item.id)].slice(0, BATAS_RIWAYAT),
    ),
  );
}

export const hapusRiwayat = (id: string) =>
  tulis(
    KUNCI.riwayat,
    JSON.stringify(bacaRiwayat().filter((r) => r.id !== id)),
  );

export const bacaAkun = () => urai(akunSchema, baca(KUNCI.akun));
export const simpanAkun = (akun: Akun) =>
  tulis(KUNCI.akun, JSON.stringify(akun));
export const keluarAkun = () => tulis(KUNCI.akun, null);

/** Id acak untuk menghitung kuota. Tidak terhubung dengan data pribadi. */
export function idPengunjung(): string {
  const ada = baca(KUNCI.pengunjung);
  if (ada) return ada;
  const baru = crypto.randomUUID();
  tulis(KUNCI.pengunjung, baru);
  return baru;
}

function langganan(beriTahu: () => void) {
  pendengar.add(beriTahu);
  // Perubahan dari tab lain.
  window.addEventListener("storage", beriTahu);
  return () => {
    pendengar.delete(beriTahu);
    window.removeEventListener("storage", beriTahu);
  };
}

function useTersimpan<T>(
  kunci: string,
  skema: z.ZodType<T>,
  kosong: T | null,
): T | null {
  // Teksnya yang dibandingkan, karena hasil JSON.parse selalu objek baru.
  const teks = useSyncExternalStore(
    langganan,
    () => baca(kunci),
    () => null,
  );
  return urai(skema, teks) ?? kosong;
}

export const useRiwayat = () =>
  useTersimpan(KUNCI.riwayat, riwayatSchema, []) ?? [];
export const useAkun = () => useTersimpan(KUNCI.akun, akunSchema, null);

export function waktuRelatif(iso: string): string {
  const hari = (waktu: Date) =>
    new Date(waktu.getFullYear(), waktu.getMonth(), waktu.getDate()).getTime();
  const waktu = new Date(iso);
  const selisih = Math.round(
    (hari(new Date()) - hari(waktu)) / (24 * 3600 * 1000),
  );
  if (selisih === 0) return "Hari ini";
  if (selisih === 1) return "Kemarin";
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(waktu);
}
