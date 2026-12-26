import { z } from "zod";

// Data peta dari backend. Bentuknya diperiksa dulu sebelum masuk ke peta.

// MapLibre membuang properti bernilai null, jadi properti yang hilang dianggap null.
const persen = z.number().min(0).max(100).nullable().default(null);

export const blokSchema = z.object({
  kode: z.string(),
  kelurahan: z.string(),
  status: z.enum(["layak", "bersyarat", "tidak_layak"]),
  penyebab: z.array(z.string()),
  skor_coffee_shop: persen,
  peringkat_coffee_shop: persen,
  skor_kedai_makanan: persen,
  peringkat_kedai_makanan: persen,
  jenis_terbaik: z
    .enum(["coffee_shop", "kedai_makanan", "setara"])
    .nullable()
    .default(null),
});

export type Blok = z.infer<typeof blokSchema>;

const objekSchema = z.object({
  nama: z.string().nullable(),
  subtipe: z.string(),
  jenis_usaha: z.enum(["coffee_shop", "kedai_makanan"]).nullable(),
  orang: z.number().nullable(),
  estimasi: z.boolean(),
});

function koleksi<T extends z.ZodType>(properti: T) {
  return z.object({
    type: z.literal("FeatureCollection"),
    features: z.array(
      z.object({
        type: z.literal("Feature"),
        geometry: z.object({
          type: z.enum(["Point", "MultiPolygon"]),
          coordinates: z.array(z.unknown()),
        }),
        properties: properti,
      }),
    ),
  });
}

const skema = {
  blok: koleksi(blokSchema),
  "lapisan/kompetitor": koleksi(objekSchema),
  "lapisan/aktivitas": koleksi(objekSchema),
};

export type SumberPeta = keyof typeof skema;

export async function ambilSumberPeta(
  sumber: SumberPeta,
): Promise<GeoJSON.FeatureCollection> {
  const balasan = await fetch(`/api/v1/${sumber}`);
  if (!balasan.ok) throw new Error(`${sumber}: HTTP ${balasan.status}`);
  return skema[sumber].parse(
    await balasan.json(),
  ) as unknown as GeoJSON.FeatureCollection;
}

/** MapLibre mengubah nilai array di properti fitur menjadi teks JSON. */
export function bacaBlok(properti: Record<string, unknown>): Blok {
  const { penyebab } = properti;
  return blokSchema.parse({
    ...properti,
    penyebab: typeof penyebab === "string" ? JSON.parse(penyebab) : penyebab,
  });
}
