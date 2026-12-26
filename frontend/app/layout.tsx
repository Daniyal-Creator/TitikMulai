import type { Metadata } from "next";
import {
  Instrument_Sans,
  Instrument_Serif,
  Pinyon_Script,
} from "next/font/google";
import "./globals.css";
import { SmoothScroll } from "@/components/SmoothScroll";

const instrumentSans = Instrument_Sans({
  variable: "--font-instrument-sans",
  subsets: ["latin"],
});

const instrumentSerif = Instrument_Serif({
  variable: "--font-instrument-serif",
  subsets: ["latin"],
  weight: "400",
});

const pinyonScript = Pinyon_Script({
  variable: "--font-pinyon-script",
  subsets: ["latin"],
  weight: "400",
});

export const metadata: Metadata = {
  title: "TitikMulai — Analisis Lokasi Usaha F&B di Kota Bogor",
  description:
    "Bantu calon pemilik usaha F&B kecil di Kota Bogor menilai kecocokan lokasi berbasis data. Skor relatif, bukan prediksi keberhasilan.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="id"
      className={`${instrumentSans.variable} ${instrumentSerif.variable} ${pinyonScript.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-cream text-black font-sans">
        <SmoothScroll>{children}</SmoothScroll>
      </body>
    </html>
  );
}
