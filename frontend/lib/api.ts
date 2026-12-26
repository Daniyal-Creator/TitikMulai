import { z } from "zod";
import type { AsumsiOmzet, RencanaAgen } from "./analisis-types";
import { bacaAkun, idPengunjung } from "./penyimpanan";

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

const jenisUsahaSchema = z.enum(["coffee_shop", "kedai_makanan"]);

const faktorKunciSchema = z.enum([
  "aktivitas",
  "kompetitor",
  "penduduk",
  "daya_beli",
  "akses",
  "magnet",
]);

const statusSchema = z.enum([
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

const sesiBaruSchema = z.object({ id: z.string(), token: z.string() });

const rencanaSchema = z.object({
  langkah: z.array(z.string()),
  bobot: z.record(faktorKunciSchema, z.number()),
  radius_analisis_m: z.number(),
  radius_cari_m: z.number(),
  penyesuaian: z.array(
    z.object({
      kunci: faktorKunciSchema,
      dari: z.number(),
      ke: z.number(),
      alasan: z.string(),
    }),
  ),
  catatan: z.string(),
  mode: z.enum(["llm", "cadangan", "bawaan"]),
});

const asumsiSchema = z.object({
  daya_tarik: z.enum(["kecil", "sedang", "besar"]),
  porsi_siang: z.number(),
  belanja_per_orang: z.number(),
  harga_per_transaksi: z.number(),
});

const omzetSchema = z.object({
  pesimis: z.number(),
  moderat: z.number(),
  optimis: z.number(),
  transaksi_hari: z.number(),
});

const hasilSchema = z.object({
  // Analisis yang dibuat sebelum Estimasi Omzet tersedia tidak punya tiga isi ini.
  asumsi: asumsiSchema.optional(),
  alasan_daya_tarik: z.string().optional(),
  omzet: omzetSchema.optional(),
  skor: z.number(),
  label: z.string(),
  peringkat_kota: z.number(),
  jumlah_kompetitor: z.number(),
  penjelasan: z.string(),
  catatan: z.array(z.string()),
  alternatif: z.array(
    z.object({
      blok: z.string(),
      nama: z.string(),
      lat: z.number(),
      lon: z.number(),
      jarak_m: z.number(),
      skor: z.number(),
      label: z.string(),
      status: z.enum(["layak", "bersyarat"]),
      alasan: z.string(),
    }),
  ),
  faktor: z.array(
    z.object({
      kunci: faktorKunciSchema,
      label: z.string(),
      nilai_mentah: z.number(),
      keterangan: z.string(),
      nilai: z.number(),
      bobot: z.number(),
      kontribusi: z.number(),
      sumber: z.string(),
      estimasi: z.boolean(),
    }),
  ),
});

const isiToolSchema = z.object({
  tool: z.string(),
  masukan: z.record(z.string(), z.unknown()).default({}),
  ringkas: z.string().default(""),
  durasi_ms: z.number().optional(),
});

const kirimanSchema = z.object({
  hasil: z.enum(["mengirim", "terkirim", "gagal", "belum_pasti", "batal"]),
  nomor: z.string().nullable(),
  alasan: z.string().nullable(),
  simulasi: z.boolean(),
});

const pratinjauPesanSchema = z.object({
  id: z.string(),
  nomor: z.string(),
  pesan: z.string(),
  simulasi: z.boolean(),
});

const sesiServerSchema = z.object({
  id: z.string(),
  status: statusSchema,
  brief_teks: z.string(),
  brief: z.object({ jenis_usaha: jenisUsahaSchema }),
  titik: z.object({ lat: z.number(), lon: z.number(), nama: z.string() }),
  dibuat: z.string(),
  rencana: rencanaSchema.nullable(),
  hasil: hasilSchema.nullable(),
  laporan: z.string().nullable(),
  kiriman: kirimanSchema.nullable(),
  kejadian: z.array(
    z.object({
      id: z.number(),
      tipe: z.string(),
      isi: z.record(z.string(), z.unknown()),
      dibuat: z.string(),
    }),
  ),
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
export type OmzetServer = z.infer<typeof omzetSchema>;
export type SesiServer = z.infer<typeof sesiServerSchema>;
export type PratinjauPesan = z.infer<typeof pratinjauPesanSchema>;
export type KejadianServer = SesiServer["kejadian"][number];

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

function kirim<T>(
  jalur: string,
  skema: z.ZodType<T>,
  isi: unknown,
  kepala: Record<string, string> = {},
) {
  return minta(jalur, skema, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...kepala },
    body: JSON.stringify(isi),
  });
}

export const cariTempat = (q: string, signal: AbortSignal) =>
  minta(`/tempat?${new URLSearchParams({ q })}`, z.array(tempatSchema), {
    signal,
  });

export const cekTitik = (lat: number, lon: number) =>
  kirim("/titik/cek", cekTitikSchema, { lat, lon });

export const buatSesi = (
  brief: string,
  titik: { lat: number; lon: number; nama?: string },
) => {
  const akun = bacaAkun();
  return kirim(
    "/sesi",
    sesiBaruSchema,
    {
      brief,
      lat: titik.lat,
      lon: titik.lon,
      nama: titik.nama?.slice(0, 120),
    },
    {
      "X-Pengunjung": idPengunjung(),
      ...(akun && { Authorization: `Bearer ${akun.token}` }),
    },
  );
};

export const masuk = (email: string, kataSandi: string) =>
  kirim("/masuk", z.object({ token: z.string(), nama: z.string() }), {
    email,
    kata_sandi: kataSandi,
  });

const kepala = (sesi: SesiBaru) => ({ Authorization: `Bearer ${sesi.token}` });

export const lihatSesi = (sesi: SesiBaru) =>
  minta(`/sesi/${sesi.id}`, sesiServerSchema, { headers: kepala(sesi) });

const statusSajaSchema = z.object({ status: statusSchema });

export const setujuiRencana = (
  sesi: SesiBaru,
  rencana: Pick<RencanaAgen, "bobot" | "radiusAnalisisM" | "radiusCariM">,
) =>
  kirim(
    `/sesi/${sesi.id}/rencana`,
    statusSajaSchema,
    {
      bobot: rencana.bobot,
      radius_analisis_m: rencana.radiusAnalisisM,
      radius_cari_m: rencana.radiusCariM,
    },
    kepala(sesi),
  );

const isiAsumsi = (asumsi: AsumsiOmzet) => ({
  daya_tarik: asumsi.dayaTarik,
  porsi_siang: asumsi.porsiSiang,
  belanja_per_orang: asumsi.belanjaPerOrang,
  harga_per_transaksi: asumsi.hargaPerTransaksi,
});

export const pratinjauOmzet = (
  sesi: SesiBaru,
  asumsi: AsumsiOmzet,
  signal: AbortSignal,
) =>
  minta(`/sesi/${sesi.id}/asumsi/pratinjau`, omzetSchema, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...kepala(sesi) },
    body: JSON.stringify(isiAsumsi(asumsi)),
    signal,
  });

export const setujuiAsumsi = (sesi: SesiBaru, asumsi: AsumsiOmzet) =>
  kirim(
    `/sesi/${sesi.id}/asumsi`,
    statusSajaSchema,
    isiAsumsi(asumsi),
    kepala(sesi),
  );

/** Simpan penerima sebentar di server, dan terima pesan persis seperti yang akan dikirim. */
export const tinjauPesan = (
  sesi: SesiBaru,
  penerima: { nama: string; nomor: string },
) =>
  minta(`/sesi/${sesi.id}/penerima`, pratinjauPesanSchema, {
    method: "PUT",
    headers: { "Content-Type": "application/json", ...kepala(sesi) },
    body: JSON.stringify(penerima),
  });

export const kirimLaporan = (sesi: SesiBaru, pratinjauId: string) =>
  kirim(
    `/sesi/${sesi.id}/aksi`,
    statusSajaSchema,
    { keputusan: "kirim", pratinjau_id: pratinjauId },
    { "X-Pengunjung": idPengunjung(), ...kepala(sesi) },
  );

export const batalkanKirim = (sesi: SesiBaru) =>
  kirim(
    `/sesi/${sesi.id}/aksi`,
    statusSajaSchema,
    { keputusan: "batal" },
    kepala(sesi),
  );

export const lanjutkanSesi = (sesi: SesiBaru) =>
  kirim(`/sesi/${sesi.id}/lanjut`, statusSajaSchema, {}, kepala(sesi));

/**
 * Baca satu aliran kejadian sampai server menutupnya. Memakai fetch, bukan EventSource,
 * karena EventSource tidak bisa mengirim header Authorization.
 */
export async function bacaKejadian(
  sesi: SesiBaru,
  sejak: number,
  signal: AbortSignal,
  terima: (kejadian: KejadianServer) => void,
): Promise<void> {
  const balasan = await fetch(`/api/v1/sesi/${sesi.id}/kejadian`, {
    headers: { ...kepala(sesi), "Last-Event-ID": String(sejak) },
    signal,
  });
  if (!balasan.ok || !balasan.body) {
    throw new GalatApi(
      balasan.status === 404 ? "SESI_TIDAK_ADA" : "TIDAK_TERHUBUNG",
      PESAN_UMUM,
    );
  }
  const pembaca = balasan.body.pipeThrough(new TextDecoderStream()).getReader();
  let sisa = "";
  for (;;) {
    const { done, value } = await pembaca.read();
    if (done) return;
    const bagian = (sisa + value).split("\n\n");
    sisa = bagian.pop() ?? "";
    for (const teks of bagian) {
      const kolom = Object.fromEntries(
        teks.split("\n").map((baris) => {
          const batas = baris.indexOf(": ");
          return [baris.slice(0, batas), baris.slice(batas + 2)];
        }),
      );
      // Baris yang diawali titik dua hanya penanda sambungan masih hidup.
      if (!kolom.id) continue;
      const { waktu, ...isi } = JSON.parse(kolom.data);
      terima({ id: Number(kolom.id), tipe: kolom.event, isi, dibuat: waktu });
    }
  }
}

export const bacaIsiTool = (isi: unknown) => isiToolSchema.safeParse(isi);
