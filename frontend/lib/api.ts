import { z } from "zod";

// Klien API backend. Semua balasan diperiksa sebelum dipakai komponen.

const penggantiSchema = z.object({
  lat: z.number(),
  lon: z.number(),
  nama: z.string(),
  blok: z.string(),
  jarak_m: z.number(),
});

const tempatSchema = z.object({
  nama: z.string(),
  wilayah: z.string(),
  lat: z.number(),
  lon: z.number(),
});

const cekTitikSchema = z.object({
  boleh: z.boolean(),
  pesan: z.string().nullable(),
  nama: z.string().nullable(),
  titik_terdekat: penggantiSchema.nullable(),
});

const briefSchema = z.object({
  jenis_usaha: z.enum(["coffee_shop", "kedai_makanan"]),
  modal_rupiah: z.number().nullable(),
  target: z.array(z.string()),
});

const sesiBaruSchema = z.object({
  id: z.string(),
  token: z.string(),
  status: z.string(),
  brief: briefSchema,
  titik: z.object({
    lat: z.number(),
    lon: z.number(),
    nama: z.string(),
    blok: z.string(),
  }),
});

const tolakSchema = z.object({
  kode: z.string(),
  pesan: z.string(),
  titik_terdekat: penggantiSchema.nullable().optional(),
});

export type Tempat = z.infer<typeof tempatSchema>;
export type TitikPengganti = z.infer<typeof penggantiSchema>;
export type HasilCekTitik = z.infer<typeof cekTitikSchema>;
export type SesiBaru = z.infer<typeof sesiBaruSchema>;

/** Permintaan yang ditolak backend, dengan pesan yang siap ditampilkan. */
export class GalatApi extends Error {
  constructor(
    readonly kode: string,
    pesan: string,
    readonly titikTerdekat: TitikPengganti | null = null,
  ) {
    super(pesan);
  }
}

const PESAN_UMUM =
  "Server sedang tidak bisa dihubungi. Coba lagi beberapa saat lagi.";

async function minta<T>(
  jalur: string,
  skema: z.ZodType<T>,
  opsi?: RequestInit,
): Promise<T> {
  let isi: unknown;
  let balasan: Response;
  try {
    balasan = await fetch(`/api/v1${jalur}`, opsi);
    isi = await balasan.json();
  } catch (galat) {
    if (opsi?.signal?.aborted) throw galat;
    throw new GalatApi("TIDAK_TERHUBUNG", PESAN_UMUM);
  }
  if (!balasan.ok) {
    const tolak = tolakSchema.safeParse(isi);
    throw tolak.success
      ? new GalatApi(
          tolak.data.kode,
          tolak.data.pesan,
          tolak.data.titik_terdekat,
        )
      : new GalatApi("GALAT_SERVER", PESAN_UMUM);
  }
  return skema.parse(isi);
}

function kirim<T>(jalur: string, skema: z.ZodType<T>, isi: unknown) {
  return minta(jalur, skema, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(isi),
  });
}

export const cariTempat = (q: string, signal: AbortSignal) =>
  minta(`/tempat?${new URLSearchParams({ q })}`, z.array(tempatSchema), {
    signal,
  });

export const cekTitik = (lat: number, lon: number) =>
  kirim("/titik/cek", cekTitikSchema, { lat, lon });

export const buatSesi = (brief: string, lat: number, lon: number) =>
  kirim("/sesi", sesiBaruSchema, { brief, lat, lon });
