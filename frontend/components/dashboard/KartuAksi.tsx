"use client";

import { useState } from "react";
import { Send, X } from "lucide-react";

type Props = {
  onKirim: (penerima: { nama: string; nomor: string }) => void;
  onBatal: () => void;
  statusKirim?: "idle" | "mengirim" | "selesai";
};

export function KartuAksi({ onKirim, onBatal, statusKirim = "idle" }: Props) {
  const [nama, setNama] = useState("Budi (mitra usaha)");
  const [nomor, setNomor] = useState("0812xxxxxx");

  return (
    <div className="rounded-[14px] border border-[#ECECEA] bg-white p-4 shadow-[0_2px_8px_rgba(0,0,0,0.04)]">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-medium tracking-[0.06em] text-[#8C8C88] uppercase">
            Persetujuan Aksi
          </p>
          <h3 className="mt-1 text-[14px] font-semibold text-[#1A1A1A]">
            Kirim Laporan Lokasi
          </h3>
        </div>
        <span className="rounded-full bg-[#FFF3E8] px-2 py-1 text-[10px] font-medium text-[#C96A1A]">
          Butuh persetujuan
        </span>
      </div>

      <p className="mt-2 text-[12px] leading-5 text-[#5C5C59]">
        Pratinjau pesan (contoh). Tidak ada pesan yang dikirim sebelum kamu
        menekan <span className="font-medium text-[#1A1A1A]">Kirim</span>.
      </p>

      <div className="mt-3 space-y-3">
        <label className="block">
          <span className="mb-1 block text-[12px] text-[#8C8C88]">
            Nama penerima
          </span>
          <input
            value={nama}
            onChange={(e) => setNama(e.target.value)}
            className="w-full rounded-[10px] border border-[#DCDCD9] px-3 py-2.5 text-[13px] text-[#1A1A1A] outline-none focus:border-[#1A1A1A]"
            placeholder="Nama penerima"
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-[12px] text-[#8C8C88]">
            Nomor WhatsApp
          </span>
          <input
            value={nomor}
            onChange={(e) => setNomor(e.target.value)}
            className="w-full rounded-[10px] border border-[#DCDCD9] px-3 py-2.5 text-[13px] text-[#1A1A1A] outline-none focus:border-[#1A1A1A]"
            placeholder="08xxxxxxxxxx"
            inputMode="tel"
          />
        </label>
      </div>

      <div className="mt-3 rounded-[10px] bg-[#F7F7F6] p-3 text-[12px] leading-5 text-[#5C5C59]">
        <p className="font-medium text-[#1A1A1A]">Pratinjau</p>
        <p className="mt-1">
          Halo {nama || "[nama]"}, ini Laporan Lokasi TitikMulai (contoh). Skor
          62/100 (Cocok) untuk coffee shop. Tautan laporan: [contoh]
        </p>
      </div>

      {statusKirim === "selesai" ? (
        <p className="mt-3 rounded-[10px] bg-[#EDF7F0] px-3 py-2 text-[12px] text-[#2E7D4F]">
          Status contoh: pesan terkirim (simulasi UI, tidak ada pengiriman
          nyata).
        </p>
      ) : (
        <div className="mt-4 flex items-center gap-2">
          <button
            type="button"
            onClick={() => onKirim({ nama, nomor })}
            disabled={statusKirim === "mengirim"}
            className="inline-flex items-center gap-2 rounded-full bg-[#F5821F] px-4 py-2.5 text-[13px] font-medium text-white transition hover:bg-[#E47518] disabled:opacity-60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
          >
            <Send size={14} aria-hidden="true" />
            {statusKirim === "mengirim" ? "Mengirim..." : "Kirim"}
          </button>
          <button
            type="button"
            onClick={onBatal}
            className="inline-flex items-center gap-2 rounded-full border border-[#DCDCD9] px-4 py-2.5 text-[13px] font-medium text-[#1A1A1A] transition hover:bg-[#F7F7F6] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
          >
            <X size={14} aria-hidden="true" />
            Batal
          </button>
        </div>
      )}
    </div>
  );
}
