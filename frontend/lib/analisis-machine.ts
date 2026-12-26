import type {
  HasilOmzet,
  KirimanLaporan,
  LogToolEntry,
  PesanAgen,
  SesiAnalisis,
  StatusSesi,
} from "./analisis-types";
import {
  bacaIsiTool,
  type KejadianServer,
  type OmzetServer,
  type SesiServer,
} from "./api";

export function labelStatus(status: StatusSesi): string {
  const map: Record<StatusSesi, string> = {
    belum_ada: "Belum mulai",
    menyusun_rencana: "Menyusun rencana",
    menunggu_rencana: "Menunggu persetujuan rencana",
    menganalisis: "Sedang menganalisis",
    menunggu_asumsi: "Menunggu persetujuan asumsi",
    membuat_laporan: "Membuat laporan",
    menunggu_aksi: "Menunggu persetujuan kirim",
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

function jam(waktu: Date, detik = false): string {
  return new Intl.DateTimeFormat("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    second: detik ? "2-digit" : undefined,
  }).format(waktu);
}

export function tambahPesan(
  sesi: SesiAnalisis,
  pesan: Omit<PesanAgen, "id" | "waktu">,
): SesiAnalisis {
  return {
    ...sesi,
    pesan: [
      ...sesi.pesan,
      { ...pesan, id: crypto.randomUUID(), waktu: jam(new Date()) },
    ],
  };
}

const NAMA_JENIS = {
  coffee_shop: "Coffee shop",
  kedai_makanan: "Kedai makanan",
} as const;

const STATUS_TOOL: Record<string, LogToolEntry["status"]> = {
  tool_mulai: "mulai",
  tool_selesai: "selesai",
  tool_gagal: "gagal",
};

/** Tambahkan satu kejadian ke log. Baris "Mulai" diganti begitu hasil tool-nya datang. */
export function tambahLog(
  log: LogToolEntry[],
  { id, tipe, isi, dibuat }: KejadianServer,
): LogToolEntry[] {
  const status = STATUS_TOOL[tipe];
  const data = bacaIsiTool(isi);
  if (!status || !data.success || log.some((l) => l.id === String(id))) {
    return log;
  }
  const { tool, masukan, ringkas, durasi_ms } = data.data;
  const terakhir = log.at(-1);
  const sisanya =
    terakhir?.status === "mulai" && terakhir.tool === tool
      ? log.slice(0, -1)
      : log;
  return [
    ...sisanya,
    {
      id: String(id),
      tool,
      status,
      masukan: Object.keys(masukan).length > 0 ? masukan : undefined,
      ringkas: ringkas || "Sedang berjalan...",
      durasiMs: durasi_ms,
      waktu: jam(new Date(dibuat), true),
    },
  ];
}

function pesanDariServer(server: SesiServer): PesanAgen[] {
  const waktuStatus = (status: string) => {
    const kejadian = server.kejadian.find((k) => k.isi.status === status);
    return kejadian ? jam(new Date(kejadian.dibuat)) : "";
  };
  const pesan: PesanAgen[] = [
    {
      id: `${server.id}-brief`,
      peran: "pengguna",
      isi: server.brief_teks,
      waktu: jam(new Date(server.dibuat)),
    },
  ];
  if (server.rencana) {
    pesan.push({
      id: `${server.id}-rencana`,
      peran: "agen",
      judul: "Rencana Agen",
      isi: "Ini cara saya akan menilai titikmu. Analisis baru berjalan setelah kamu menekan Jalankan.",
      waktu: waktuStatus("menunggu_rencana"),
    });
  }
  if (waktuStatus("menganalisis")) {
    pesan.push({
      id: `${server.id}-jalan`,
      peran: "sistem",
      judul: "Analisis dimulai",
      isi: "Rencana disetujui. Setiap langkah agen tercatat di log.",
      waktu: waktuStatus("menganalisis"),
    });
  }
  if (server.hasil) {
    pesan.push({
      id: `${server.id}-hasil`,
      peran: "agen",
      judul: "Hasil analisis",
      isi: server.hasil.penjelasan,
      waktu: waktuStatus("menunggu_asumsi"),
    });
    server.hasil.catatan.forEach((isi, i) =>
      pesan.push({
        id: `${server.id}-catatan-${i}`,
        peran: "sistem",
        judul: "Catatan keterbatasan",
        isi,
        waktu: waktuStatus("menunggu_asumsi"),
      }),
    );
  }
  if (waktuStatus("membuat_laporan")) {
    pesan.push({
      id: `${server.id}-asumsi`,
      peran: "sistem",
      judul: "Asumsi disetujui",
      isi: "Estimasi omzet dikunci dengan asumsi yang kamu setujui.",
      waktu: waktuStatus("membuat_laporan"),
    });
  }
  if (server.laporan) {
    pesan.push({
      id: `${server.id}-laporan`,
      peran: "agen",
      judul: "Laporan Lokasi",
      isi: "Laporanmu sudah jadi. Kamu bisa mengunduhnya, membagikan tautannya, atau mengirimnya lewat WhatsApp.",
      waktu: waktuStatus("menunggu_aksi"),
    });
  }
  if (server.status === "selesai" && server.kiriman) {
    pesan.push({
      id: `${server.id}-kiriman`,
      peran: "sistem",
      ...ringkasKiriman(server.kiriman),
      waktu: waktuStatus("selesai"),
    });
  }
  return pesan;
}

function ringkasKiriman({
  hasil,
  nomor,
  simulasi,
}: KirimanLaporan): Pick<PesanAgen, "judul" | "isi"> {
  if (hasil === "batal") {
    return {
      judul: "Pengiriman dibatalkan",
      isi: "Laporan tetap bisa diunduh atau dibagikan lewat tautan.",
    };
  }
  return simulasi
    ? {
        judul: "Simulasi pengiriman selesai",
        isi: `Tidak ada pesan yang benar-benar dikirim ke ${nomor}, karena WhatsApp belum tersambung.`,
      }
    : {
        judul: "Laporan dikirim",
        isi: `Pesan untuk ${nomor} sudah diterima layanan WhatsApp. Nomornya sudah dihapus dari server.`,
      };
}

export const dariOmzet = (omzet: OmzetServer): HasilOmzet => ({
  pesimis: omzet.pesimis,
  moderat: omzet.moderat,
  optimis: omzet.optimis,
  transaksiHari: omzet.transaksi_hari,
});

export const namaSesi = (server: SesiServer) =>
  `${NAMA_JENIS[server.brief.jenis_usaha]} - ${server.titik.nama}`;

/** Keadaan di layar selalu mengikuti server. Pesan sebelum sesi ini dipertahankan. */
export function dariServer(
  sesi: SesiAnalisis,
  server: SesiServer,
): SesiAnalisis {
  const { rencana, hasil } = server;
  return {
    ...sesi,
    id: server.id,
    nama: namaSesi(server),
    status: server.status,
    brief: server.brief_teks,
    jenisUsaha: server.brief.jenis_usaha,
    titik: server.titik,
    rencana: rencana
      ? {
          langkah: rencana.langkah,
          bobot: rencana.bobot,
          radiusAnalisisM: rencana.radius_analisis_m,
          radiusCariM: rencana.radius_cari_m,
          penyesuaian: rencana.penyesuaian,
          catatan: rencana.catatan,
          mode: rencana.mode,
        }
      : undefined,
    skor: hasil?.skor,
    labelSkor: hasil?.label,
    peringkatKota: hasil?.peringkat_kota,
    jumlahKompetitor: hasil?.jumlah_kompetitor,
    faktor: hasil?.faktor.map((f) => ({
      kunci: f.kunci,
      label: f.label,
      keterangan: f.keterangan,
      nilaiMentah: f.nilai_mentah,
      persentil: f.nilai,
      bobot: f.bobot,
      kontribusi: f.kontribusi,
      sumber: f.sumber,
      estimasi: f.estimasi,
    })),
    alternatif: hasil?.alternatif.map((a) => ({
      id: a.blok,
      nama: a.nama,
      lat: a.lat,
      lon: a.lon,
      skor: a.skor,
      label: a.label,
      alasan: a.alasan,
      statusLahan: a.status,
      jarakM: a.jarak_m,
    })),
    asumsi: hasil?.asumsi && {
      dayaTarik: hasil.asumsi.daya_tarik,
      porsiSiang: hasil.asumsi.porsi_siang,
      belanjaPerOrang: hasil.asumsi.belanja_per_orang,
      hargaPerTransaksi: hasil.asumsi.harga_per_transaksi,
    },
    alasanDayaTarik: hasil?.alasan_daya_tarik,
    omzet: hasil?.omzet && dariOmzet(hasil.omzet),
    laporan: server.laporan ?? undefined,
    kiriman: server.kiriman ?? undefined,
    log: server.kejadian.reduce<LogToolEntry[]>(tambahLog, []),
    pesan: [
      ...sesi.pesan.filter((p) => !p.id.startsWith(server.id)),
      ...pesanDariServer(server),
    ],
    contohData: false,
  };
}
