import { z } from "zod";

export const statusSesiSchema = z.enum([
  "belum_ada",
  "menyusun_rencana",
  "menunggu_rencana",
  "menganalisis",
  "menunggu_asumsi",
  "membuat_laporan",
  "menunggu_aksi",
  "mengirim",
  "selesai",
  "gagal",
]);

export const titikSchema = z.object({
  lat: z.number().min(-7).max(-6),
  lon: z.number().min(106).max(107),
  nama: z.string().optional(),
});

export const faktorSchema = z.object({
  kunci: z.enum([
    "aktivitas",
    "kompetitor",
    "penduduk",
    "daya_beli",
    "akses",
    "magnet",
  ]),
  label: z.string(),
  nilaiMentah: z.number(),
  persentil: z.number().min(0).max(100),
  bobot: z.number().min(0).max(100),
  kontribusi: z.number(),
  sumber: z.string(),
  estimasi: z.boolean(),
});

export const rencanaSchema = z.object({
  langkah: z.array(z.string()),
  bobot: z.object({
    aktivitas: z.number(),
    kompetitor: z.number(),
    penduduk: z.number(),
    daya_beli: z.number(),
    akses: z.number(),
    magnet: z.number(),
  }),
  radiusAnalisisM: z.number().min(500).max(2000),
  radiusCariM: z.number().min(500).max(2000),
  penyesuaian: z.array(
    z.object({
      kunci: z.enum([
        "aktivitas",
        "kompetitor",
        "penduduk",
        "daya_beli",
        "akses",
        "magnet",
      ]),
      dari: z.number(),
      ke: z.number(),
      alasan: z.string(),
    }),
  ),
  catatan: z.string(),
  mode: z.enum(["llm", "cadangan", "bawaan"]),
});

export const alternatifSchema = z.object({
  id: z.string(),
  nama: z.string(),
  lat: z.number(),
  lon: z.number(),
  skor: z.number().min(0).max(100),
  label: z.string(),
  alasan: z.string(),
  statusLahan: z.enum(["layak", "bersyarat", "tidak_layak"]),
});

export const logToolSchema = z.object({
  id: z.string(),
  tool: z.string(),
  status: z.enum(["mulai", "selesai", "gagal"]),
  masukan: z.record(z.string(), z.unknown()).optional(),
  ringkas: z.string(),
  durasiMs: z.number().optional(),
  waktu: z.string(),
});

export const asumsiSchema = z.object({
  dayaTarik: z.enum(["kecil", "sedang", "besar"]),
  porsiSiang: z.number().min(0).max(1),
  belanjaPerOrang: z.number().min(0),
  hargaPerTransaksi: z.number().min(0),
  hariBuka: z.number().min(1).max(31),
});

export const omzetSchema = z.object({
  pesimis: z.number(),
  moderat: z.number(),
  optimis: z.number(),
  transaksiHari: z.number(),
});

export const pesanSchema = z.object({
  id: z.string(),
  peran: z.enum(["pengguna", "agen", "sistem"]),
  judul: z.string().optional(),
  isi: z.string(),
  waktu: z.string(),
});

export const sesiSchema = z.object({
  id: z.string(),
  nama: z.string(),
  status: statusSesiSchema,
  brief: z.string(),
  jenisUsaha: z.enum(["coffee_shop", "kedai_makanan"]).optional(),
  modal: z.string().optional(),
  target: z.string().optional(),
  titik: titikSchema.optional(),
  rencana: rencanaSchema.optional(),
  skor: z.number().min(0).max(100).optional(),
  labelSkor: z.string().optional(),
  peringkatKota: z.number().min(0).max(100).optional(),
  faktor: z.array(faktorSchema).optional(),
  alternatif: z.array(alternatifSchema).optional(),
  asumsi: asumsiSchema.optional(),
  omzet: omzetSchema.optional(),
  log: z.array(logToolSchema),
  pesan: z.array(pesanSchema),
  contohData: z.boolean(),
});

export type SesiParsed = z.infer<typeof sesiSchema>;
