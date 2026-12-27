import type { NextConfig } from "next";
import path from "path";

const nextConfig: NextConfig = {
  /* config options here */
  experimental: {
    agentFeedback: true,
  },
  // Di laptop, permintaan /api diteruskan ke backend lokal.
  // Di Vercel, /api sudah diarahkan ke backend sebelum sampai ke Next.js.
  async rewrites() {
    const backend = process.env.API_URL ?? "http://127.0.0.1:8000";
    return [{ source: "/api/:path*", destination: `${backend}/api/:path*` }];
  },
  // Pendaftaran belum tersedia, jadi alamat lamanya diarahkan ke halaman masuk.
  async redirects() {
    return [{ source: "/register", destination: "/login", permanent: false }];
  },
  // Alamat pengecil gambar (/_next/image) dijawab 404 di Vercel dengan susunan layanan kita.
  // Karena itu gambar dikirim apa adanya. Kecilkan berkasnya sebelum ditaruh di public/.
  images: { unoptimized: true },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    root: path.resolve(__dirname),
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
