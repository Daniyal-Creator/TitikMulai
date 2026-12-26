import type { StaticImageData } from "next/image";

import writeBriefImage from "@/public/swiperWorkflowImage/writeBriefImage.jpg";
import planningAgentImage from "@/public/swiperWorkflowImage/planningAgentImage.jpg";
import analysScoreImage from "@/public/swiperWorkflowImage/analysScoreImage.jpg";
import estimatePriceImage from "@/public/swiperWorkflowImage/estimatePriceImage.jpg";
import sendMessageImage from "@/public/swiperWorkflowImage/sendMessageImage.jpg";

export const navItems = [
  { label: "Beranda", href: "#beranda" },
  { label: "Cara Kerja", href: "#cara-kerja" },
  { label: "Contoh Analisis", href: "#contoh-analisis" },
  { label: "Fitur", href: "#fitur" },
  { label: "Laporan", href: "#laporan" },
];

export const heroContent = {
  script: "TitikMulai",
  title: "yang cocok untuk usaha kamu.",
  subtitle:
    "Bantu calon pemilik usaha F&B kecil di Kota Bogor menilai kecocokan lokasi berbasis data. Bukan prediksi keberhasilan, tapi gambaran yang lebih jelas sebelum memulai.",
  badge: "TITIKMULAI • KOTA BOGOR • ANALISIS LOKASI • ",
  cta: "Analisis Lokasi",
  note: "Khusus Wilayah Layanan Kota Bogor (6 kecamatan, 68 kelurahan).",
};

export const briefFormFields = {
  brief: {
    label: "Brief usaha",
    placeholder: "Buka coffee shop, modal 150 juta, target mahasiswa",
    hint: "Tulis rencana usahamu dengan bahasa sehari-hari.",
  },
  jenisUsaha: {
    label: "Jenis usaha",
    options: ["Coffee shop", "Kedai makanan"],
  },
  modal: {
    label: "Modal (opsional)",
    placeholder: "Contoh: 150 juta",
  },
  lokasi: {
    label: "Lokasi / titik",
    placeholder: "Cari alamat atau pilih titik di peta",
  },
};

export type CarouselSlide = {
  id: string;
  step: string;
  title: string;
  description: string;
  image: string | StaticImageData;
};

export const approachSlides: CarouselSlide[] = [
  {
    id: "brief",
    step: "Langkah 1",
    title: "Tulis Brief & Pilih Titik",
    description:
      "Ceritakan rencana usahamu dan pilih titik di Kota Bogor. Titik di luar wilayah atau lahan tidak layak akan ditolak dengan alasan yang jelas.",
    image: writeBriefImage,
  },
  {
    id: "rencana",
    step: "Langkah 2",
    title: "Rencana Agen & Persetujuan",
    description:
      "Agen menyusun rencana analisis—bobot, radius, dan filter—beserta alasannya. Kamu bisa ubah lalu jalankan saat sudah setuju.",
    image: planningAgentImage,
  },
  {
    id: "analisis",
    step: "Langkah 3",
    title: "Analisis & Skor Lokasi",
    description:
      "Lihat Skor Kecocokan Lokasi 0–100, rincian per faktor, 3 titik alternatif, dan peta blok. Setiap angka bisa ditelusuri ke sumbernya.",
    image: analysScoreImage,
  },
  {
    id: "omzet",
    step: "Langkah 4",
    title: "Estimasi Omzet & Persetujuan Asumsi",
    description:
      "Agen menghitung rentang omzet (pesimis, moderat, optimis). Kamu bisa mengubah asumsi sebelum hasil dikunci.",
    image: estimatePriceImage,
  },
  {
    id: "laporan",
    step: "Langkah 5",
    title: "Laporan & Kirim WhatsApp",
    description:
      "Laporan PDF siap dibagikan. Pesan WhatsApp ke penerima yang kamu pilih hanya terkirim setelah kamu menekan Kirim.",
    image: sendMessageImage,
  },
];

export type AnalysisCard = {
  id: string;
  name: string;
  area: string;
  badgeType: string;
  badgeStatus: string;
  score: string;
  label: string;
  rank: string;
  revenue: string;
  image: string | StaticImageData;
};

export const analysisExamples: AnalysisCard[] = [
  {
    id: "a1",
    name: "Titik Jalan Utama",
    area: "Sekitar jalan utama, Kota Bogor",
    badgeType: "Coffee shop",
    badgeStatus: "Layak",
    score: "74/100",
    label: "",
    rank: "Lebih cocok dari 71% titik lain",
    revenue: "Rp18–32 juta/bulan",
    image: "/images/square.svg",
  },
  {
    id: "a2",
    name: "Titik Dekat Kampus",
    area: "Sekitar area kampus, Kota Bogor",
    badgeType: "Coffee shop",
    badgeStatus: "Layak",
    score: "81/100",
    label: "",
    rank: "Lebih cocok dari 84% titik lain",
    revenue: "Rp22–40 juta/bulan",
    image: "/images/portrait.svg",
  },
  {
    id: "a3",
    name: "Titik Kawasan Kuliner",
    area: "Area ramai pengunjung, Kota Bogor",
    badgeType: "Kedai makanan",
    badgeStatus: "Layak bersyarat",
    score: "58/100",
    label: "",
    rank: "Lebih cocok dari 55% titik lain",
    revenue: "Rp15–28 juta/bulan",
    image: "/images/wide.svg",
  },
  {
    id: "a4",
    name: "Titik Permukiman",
    area: "Kawasan permukiman, Kota Bogor",
    badgeType: "Kedai makanan",
    badgeStatus: "Layak",
    score: "67/100",
    label: "",
    rank: "Lebih cocok dari 63% titik lain",
    revenue: "Rp12–24 juta/bulan",
    image: "/images/square.svg",
  },
  {
    id: "a5",
    name: "Titik Dekat Stasiun",
    area: "Akses transportasi umum, Kota Bogor",
    badgeType: "Coffee shop",
    badgeStatus: "Layak",
    score: "69/100",
    label: "",
    rank: "Lebih cocok dari 66% titik lain",
    revenue: "Rp16–30 juta/bulan",
    image: "/images/portrait.svg",
  },
  {
    id: "a6",
    name: "Titik Area Wisata",
    area: "Dekat magnet pengunjung, Kota Bogor",
    badgeType: "Kedai makanan",
    badgeStatus: "Layak bersyarat",
    score: "52/100",
    label: "",
    rank: "Lebih cocok dari 48% titik lain",
    revenue: "Rp10–20 juta/bulan",
    image: "/images/wide.svg",
  },
];

export const whyPoints = [
  {
    type: "stat" as const,
    value: "Terkoneksi dengan",
    label: "Kecamatan / Kelurahan",
    note: "Wilayah Layanan Kota Bogor",
  },
  {
    type: "card" as const,
    icon: "target",
    title: "Skor Transparan per Faktor",
    description:
      "Setiap skor bisa ditelusuri ke faktor dan sumber datanya. Bukan angka gelap, bukan janji keberhasilan.",
  },
  { type: "empty" as const },
  {
    type: "card" as const,
    icon: "sliders",
    title: "Rencana yang Bisa Kamu Kendalikan",
    description:
      "Agen menyusun rencana analisis, tapi kamu yang memutuskan: ubah bobot dan radius, lalu jalankan saat setuju.",
  },
  {
    type: "card" as const,
    icon: "shield",
    title: "Asumsi Omzet Bisa Diubah",
    description:
      "Rentang omzet dihitung dari asumsi yang terbuka. Kamu bisa menyesuaikannya sebelum hasil dikunci.",
  },
  { type: "empty" as const },
  {
    type: "card" as const,
    icon: "send",
    title: "Kirim Hanya dengan Persetujuan",
    description:
      "Laporan WhatsApp hanya dikirim setelah kamu meninjau dan menekan Kirim. Tidak ada aksi diam-diam.",
  },
  {
    type: "stat" as const,
    value: "3",
    label: "Gerbang Persetujuan",
    note: "Rencana · Asumsi · Aksi",
  },
];

export const featureItems = [
  {
    num: "01",
    title: "Brief & Pilih Titik",
    description:
      "Tulis rencana usaha dengan bahasa sehari-hari, lalu pilih titik di peta Kota Bogor. Titik di luar wilayah atau lahan tidak layak ditolak dengan penjelasan yang jelas.",
    image: writeBriefImage,
  },
  {
    num: "02",
    title: "Rencana Agen + 3 Gerbang",
    description:
      "Agen mengurai brief jadi rencana analisis yang bisa kamu ubah. Tiga gerbang persetujuan menjaga keputusan penting tetap di tanganmu.",
    image: planningAgentImage,
  },
  {
    num: "03",
    title: "Skor, Peta Blok & Titik Alternatif",
    description:
      "Dapatkan Skor Kecocokan Lokasi 0–100, rincian 6 faktor, peta status lahan per blok, dan 3 titik alternatif yang lebih cocok di sekitarmu.",
    image: analysScoreImage,
  },
  {
    num: "04",
    title: "Estimasi Omzet & Laporan WhatsApp",
    description:
      "Lihat rentang omzet dengan asumsi yang bisa diubah, lalu buat laporan PDF dan kirim ke penerima pilihanmu lewat WhatsApp setelah setuju.",
    image: estimatePriceImage,
  },
];

export type ShowcaseSlide = {
  id: string;
  chip: string;
  chipSub: string;
  title: string;
  body: string;
  meta: string;
  image: string | StaticImageData;
};

export const showcaseSlides: ShowcaseSlide[] = [
  {
    id: "ringkasan",
    chip: "Ringkasan Skor",
    chipSub: "Hasil analisis",
    title: "Skor Kecocokan Lokasi",
    body: "“Titik ini mendapat 74/100 (Cocok) untuk coffee shop. Lebih cocok dari 71% titik lain di Kota Bogor. Faktor terkuat: pusat aktivitas dan akses.”",
    meta: "Contoh pratinjau laporan",
    image: "/images/report.svg",
  },
  {
    id: "alternatif",
    chip: "Titik Alternatif",
    chipSub: "3 saran titik",
    title: "Alternatif di Sekitar",
    body: "“Ditemukan 3 titik alternatif dengan skor lebih tinggi dalam radius 2 km. Semua berada di blok layak dan punya alasan yang bisa kamu lihat.”",
    meta: "Contoh pratinjau laporan",
    image: "/images/wide.svg",
  },
  {
    id: "omzet",
    chip: "Estimasi Omzet",
    chipSub: "Rentang bulanan",
    title: "Estimasi Omzet Bulanan",
    body: "“Rentang omzet: Rp18–32 juta/bulan (pesimis–optimis). Asumsi: daya tarik sedang, porsi siang 30%, belanja sesuai kategori.”",
    meta: "Contoh pratinjau laporan",
    image: estimatePriceImage,
  },
  {
    id: "checklist",
    chip: "Checklist Survei",
    chipSub: "Langkah lapangan",
    title: "Checklist Survei Lapangan",
    body: "“Cek kondisi bangunan, akses pejalan kaki, jam ramai sekitar, dan kompetitor terdekat. Gunakan checklist ini saat survei langsung.”",
    meta: "Contoh pratinjau laporan",
    image: "/images/portrait.svg",
  },
  {
    id: "kirim",
    chip: "Kirim ke Penerima",
    chipSub: "Lewat WhatsApp",
    title: "Pratinjau Pesan WhatsApp",
    body: "“Halo Budi, ini laporan analisis lokasi TitikMulai untuk coffee shop. Skor 74/100 (Cocok). Lihat laporan lengkap: [tautan].”",
    meta: "Contoh pratinjau — tidak terkirim tanpa Persetujuan Aksi",
    image: "/images/report.svg",
  },
];

export const faqItems = [
  {
    q: "Apa itu Skor Kecocokan Lokasi?",
    a: "Angka 0–100 yang menunjukkan seberapa cocok satu jenis usaha dengan lingkungan sebuah titik, dibanding titik lain di Kota Bogor. Ini bukan prediksi keberhasilan usaha.",
  },
  {
    q: "Wilayah mana yang didukung?",
    a: "Saat ini hanya Kota Bogor (6 kecamatan, 68 kelurahan). Titik di luar wilayah layanan akan ditolak dengan saran titik terdekat.",
  },
  {
    q: "Jenis usaha apa yang bisa dianalisis?",
    a: "Saat ini: coffee shop dan kedai makanan. Setiap jenis usaha punya bobot faktor penilaian yang berbeda.",
  },
  {
    q: "Apakah hasil analisis langsung dikirim?",
    a: "Tidak. Ada 3 gerbang persetujuan: rencana, asumsi omzet, dan aksi kirim WhatsApp. Kamu memutuskan setiap langkah penting.",
  },
];

export const footerContent = {
  brand:
    "TitikMulai membantu calon pemilik usaha F&B kecil di Kota Bogor menilai kecocokan lokasi berbasis data — dengan kendali tetap di tanganmu.",
  columns: [
    {
      title: "Produk",
      links: [
        { label: "Cara Kerja", href: "#cara-kerja" },
        { label: "Fitur", href: "#fitur" },
        { label: "Contoh Analisis", href: "#contoh-analisis" },
      ],
    },
    {
      title: "Tentang",
      links: [
        { label: "Wilayah: Kota Bogor", href: "#beranda" },
        { label: "Coffee shop & Kedai makanan", href: "#fitur" },
        { label: "FAQ", href: "#faq" },
      ],
    },
    {
      title: "Catatan",
      links: [
        { label: "Bukan prediksi keberhasilan", href: "#faq" },
        { label: "Skor bersifat relatif", href: "#faq" },
        { label: "Contoh data berlabel jelas", href: "#contoh-analisis" },
      ],
    },
  ],
  cta: "Coba analisis lokasi pertamamu.",
  contactLabel: "",
  contactValue: "TitikMulai — Usaha Anda",
  copyright: "© 2026 TitikMulai. Semua hak cipta dilindungi.",
  note: "Skor kecocokan bersifat relatif, bukan prediksi keberhasilan usaha.",
};
