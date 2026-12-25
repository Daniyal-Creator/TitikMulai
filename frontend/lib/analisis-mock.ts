import { sesiSchema } from "./analisis-schema";
import type {
  AsumsiOmzet,
  FaktorSkor,
  HasilOmzet,
  LogToolEntry,
  PesanAgen,
  RencanaAgen,
  SesiAnalisis,
  TitikAlternatif,
} from "./analisis-types";

export const CONTOH_BRIEF =
  "Buka coffee shop, modal 150 juta, target mahasiswa.";

export const CONTOH_TITIK = {
  lat: -6.5971,
  lon: 106.8066,
  nama: "Jl. Pajajaran, Bogor Tengah (Contoh)",
};

export const CONTOH_RIWAYAT_SESI = [
  { id: "sesi-demo-1", nama: "Coffee shop - Pajajaran", waktu: "Hari ini" },
  { id: "sesi-demo-2", nama: "Kedai makan - Taman Sari", waktu: "Kemarin" },
];

export const rencanaMock: RencanaAgen = {
  langkah: [
    "query_penduduk",
    "cari_pusat_aktivitas",
    "cari_kompetitor",
    "hitung_akses",
    "klasifikasi_blok",
    "hitung_skor",
    "cari_titik_alternatif",
  ],
  bobot: {
    aktivitas: 38,
    kompetitor: 18.33,
    penduduk: 13.33,
    daya_beli: 13.33,
    akses: 10.33,
    magnet: 6.67,
  },
  radiusAnalisisM: 1000,
  radiusCariM: 2000,
  penyesuaian: [
    {
      kunci: "aktivitas",
      dari: 30,
      ke: 38,
      alasan: "Target mahasiswa → bobot pusat aktivitas dinaikkan.",
    },
  ],
  catatan:
    "Contoh data. Bobot disesuaikan dari brief; total tetap 100% dan dibatasi aturan.",
  mode: "bawaan",
};

export const faktorMock: FaktorSkor[] = [
  {
    kunci: "aktivitas",
    label: "Pusat aktivitas (Populasi Siang)",
    nilaiMentah: 4200,
    persentil: 78,
    bobot: 38,
    kontribusi: 29.6,
    sumber: "OSM + pendataan (contoh)",
    estimasi: true,
  },
  {
    kunci: "kompetitor",
    label: "Kompetitor sejenis",
    nilaiMentah: 14,
    persentil: 61,
    bobot: 18.33,
    kontribusi: 11.2,
    sumber: "OSM (contoh)",
    estimasi: false,
  },
  {
    kunci: "penduduk",
    label: "Penduduk dalam radius",
    nilaiMentah: 18500,
    persentil: 66,
    bobot: 13.33,
    kontribusi: 8.8,
    sumber: "BPS (contoh)",
    estimasi: true,
  },
  {
    kunci: "daya_beli",
    label: "Indikator daya beli",
    nilaiMentah: 24,
    persentil: 59,
    bobot: 13.33,
    kontribusi: 7.9,
    sumber: "OSM (contoh)",
    estimasi: true,
  },
  {
    kunci: "akses",
    label: "Akses jalan & transportasi",
    nilaiMentah: 120,
    persentil: 74,
    bobot: 10.33,
    kontribusi: 7.6,
    sumber: "OSM (contoh)",
    estimasi: false,
  },
  {
    kunci: "magnet",
    label: "Magnet pengunjung luar kota",
    nilaiMentah: 3,
    persentil: 52,
    bobot: 6.67,
    kontribusi: 3.5,
    sumber: "OSM/BPS (contoh)",
    estimasi: true,
  },
];

export const alternatifMock: TitikAlternatif[] = [
  {
    id: "alt-1",
    nama: "Dekat Kampus A (Contoh)",
    lat: -6.5898,
    lon: 106.8061,
    skor: 74,
    label: "Cocok",
    alasan: "Lebih dekat pusat aktivitas mahasiswa, kompetitor masih seimbang.",
    statusLahan: "layak",
  },
  {
    id: "alt-2",
    nama: "Koridor Jalan Utama B (Contoh)",
    lat: -6.6012,
    lon: 106.7994,
    skor: 71,
    label: "Cocok",
    alasan: "Akses jalan lebih baik, populasi siang tinggi.",
    statusLahan: "layak",
  },
  {
    id: "alt-3",
    nama: "Area Perdagangan C (Contoh)",
    lat: -6.5942,
    lon: 106.8142,
    skor: 68,
    label: "Cocok",
    alasan: "Daya beli sekitar lebih tinggi, perlu cek kondisi bangunan.",
    statusLahan: "bersyarat",
  },
];

export const asumsiMock: AsumsiOmzet = {
  dayaTarik: "sedang",
  porsiSiang: 0.3,
  belanjaPerOrang: 120000,
  hargaPerTransaksi: 25000,
  hariBuka: 30,
};

export const omzetMock: HasilOmzet = {
  pesimis: 18000000,
  moderat: 25000000,
  optimis: 32000000,
  transaksiHari: 33,
};

export const logToolMock: LogToolEntry[] = [
  {
    id: "log-1",
    tool: "cek_wilayah_layanan",
    status: "selesai",
    masukan: { lat: -6.5971, lon: 106.8066 },
    ringkas: "Titik di dalam Kota Bogor, blok layak.",
    durasiMs: 42,
    waktu: "10:21:01",
  },
  {
    id: "log-2",
    tool: "query_penduduk",
    status: "selesai",
    masukan: { radius_m: 1000 },
    ringkas: "18.500 penduduk (estimasi).",
    durasiMs: 84,
    waktu: "10:21:02",
  },
  {
    id: "log-3",
    tool: "cari_pusat_aktivitas",
    status: "selesai",
    masukan: { radius_m: 1000 },
    ringkas: "12 titik aktivitas, populasi siang 4.200.",
    durasiMs: 120,
    waktu: "10:21:03",
  },
  {
    id: "log-4",
    tool: "cari_kompetitor",
    status: "selesai",
    masukan: { radius_m: 500 },
    ringkas: "14 coffee shop sejenis.",
    durasiMs: 96,
    waktu: "10:21:04",
  },
  {
    id: "log-5",
    tool: "hitung_akses",
    status: "selesai",
    ringkas: "120 m ke jalan utama, 350 m ke transit.",
    durasiMs: 61,
    waktu: "10:21:05",
  },
  {
    id: "log-6",
    tool: "klasifikasi_blok",
    status: "selesai",
    ringkas: "Blok layak, jenis terbaik: coffee shop.",
    durasiMs: 38,
    waktu: "10:21:05",
  },
  {
    id: "log-7",
    tool: "hitung_skor",
    status: "selesai",
    ringkas: "Skor 62/100 (Cocok), peringkat 71%.",
    durasiMs: 55,
    waktu: "10:21:06",
  },
  {
    id: "log-8",
    tool: "cari_titik_alternatif",
    status: "selesai",
    masukan: { radius_m: 2000 },
    ringkas: "3 titik alternatif ditemukan.",
    durasiMs: 73,
    waktu: "10:21:06",
  },
];

export function createInitialSesi(): SesiAnalisis {
  const sesi: SesiAnalisis = {
    id: "sesi-baru",
    nama: "Analisis baru",
    status: "belum_ada",
    brief: "",
    log: [],
    pesan: [],
    contohData: true,
  };
  return sesiSchema.parse(sesi);
}

export function createRencanaPesan(brief: string): PesanAgen[] {
  const now = "10:20";
  return [
    {
      id: "p-1",
      peran: "pengguna",
      isi: brief,
      waktu: now,
    },
    {
      id: "p-2",
      peran: "agen",
      judul: "Rencana Agen (Contoh data)",
      isi: "Saya akan cek wilayah, ambil data penduduk/aktivitas/kompetitor/akses, lalu hitung skor dan cari titik alternatif. Rencana ini menunggu persetujuanmu.",
      waktu: "10:20",
    },
  ];
}

export function createHasilPesan(): PesanAgen {
  return {
    id: "p-3",
    peran: "agen",
    judul: "Hasil analisis (Contoh data)",
    isi: "Skor 62/100 (Cocok). Titik ini lebih cocok dari 71% titik lain di Kota Bogor untuk coffee shop. Lihat rincian faktor dan 3 titik alternatif di peta.",
    waktu: "10:21",
  };
}

export const contohTitikTidakLayak = {
  lat: -6.6015,
  lon: 106.7972,
  nama: "Titik di atas sungai (Contoh)",
  alasan: "Titik berada di area tidak layak (sungai/badan air).",
  saran: {
    lat: -6.6008,
    lon: 106.7981,
    nama: "Titik terdekat yang layak (Contoh)",
  },
};
