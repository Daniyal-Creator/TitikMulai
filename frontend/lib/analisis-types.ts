export type StatusSesi =
  | "belum_ada"
  | "menyusun_rencana"
  | "menunggu_rencana"
  | "menganalisis"
  | "menunggu_asumsi"
  | "membuat_laporan"
  | "menunggu_aksi"
  | "mengirim"
  | "selesai"
  | "gagal";

export type JenisUsaha = "coffee_shop" | "kedai_makanan";

export type StatusLahan = "layak" | "bersyarat" | "tidak_layak";

export type LayerPeta =
  | "titik_alternatif"
  | "kompetitor"
  | "pusat_aktivitas"
  | "status_lahan"
  | "jenis_usaha_terbaik";

export type TitikKoordinat = {
  lat: number;
  lon: number;
  nama?: string;
};

export type FaktorKunci =
  "aktivitas" | "kompetitor" | "penduduk" | "daya_beli" | "akses" | "magnet";

export type FaktorSkor = {
  kunci: FaktorKunci;
  label: string;
  keterangan?: string;
  nilaiMentah: number;
  persentil: number;
  bobot: number;
  kontribusi: number;
  sumber: string;
  estimasi: boolean;
};

export type RencanaAgen = {
  langkah: string[];
  bobot: Record<FaktorKunci, number>;
  radiusAnalisisM: number;
  radiusCariM: number;
  penyesuaian: {
    kunci: FaktorKunci;
    dari: number;
    ke: number;
    alasan: string;
  }[];
  catatan: string;
  mode: "llm" | "cadangan" | "bawaan";
};

export type TitikAlternatif = {
  id: string;
  nama: string;
  lat: number;
  lon: number;
  skor: number;
  label: string;
  alasan: string;
  statusLahan: StatusLahan;
  jarakM: number;
};

export type LogToolEntry = {
  id: string;
  tool: string;
  status: "mulai" | "selesai" | "gagal";
  masukan?: Record<string, unknown>;
  ringkas: string;
  durasiMs?: number;
  waktu: string;
};

export type AsumsiOmzet = {
  dayaTarik: "kecil" | "sedang" | "besar";
  porsiSiang: number;
  belanjaPerOrang: number;
  hargaPerTransaksi: number;
};

export type HasilOmzet = {
  pesimis: number;
  moderat: number;
  optimis: number;
  transaksiHari: number;
};

/** Nasib pengiriman WhatsApp. Nomornya selalu disamarkan oleh server. */
export type KirimanLaporan = {
  hasil: "mengirim" | "terkirim" | "gagal" | "belum_pasti" | "batal";
  nomor: string | null;
  alasan: string | null;
  simulasi: boolean;
};

export type PesanAgen = {
  id: string;
  peran: "pengguna" | "agen" | "sistem";
  judul?: string;
  isi: string;
  waktu: string;
};

export type SesiAnalisis = {
  id: string;
  nama: string;
  status: StatusSesi;
  brief: string;
  jenisUsaha?: JenisUsaha;
  modal?: string;
  target?: string;
  titik?: TitikKoordinat;
  rencana?: RencanaAgen;
  skor?: number;
  labelSkor?: string;
  peringkatKota?: number;
  faktor?: FaktorSkor[];
  jumlahKompetitor?: number;
  alternatif?: TitikAlternatif[];
  asumsi?: AsumsiOmzet;
  alasanDayaTarik?: string;
  omzet?: HasilOmzet;
  /** Jalur PDF Laporan Lokasi, tersedia setelah asumsi disetujui. */
  laporan?: string;
  kiriman?: KirimanLaporan;
  log: LogToolEntry[];
  pesan: PesanAgen[];
  contohData: boolean;
};
