"use client";

import { useState } from "react";
import { Eye, Send, X } from "lucide-react";
import type { KirimanLaporan } from "@/lib/analisis-types";
import type { PratinjauPesan } from "@/lib/api";

type Props = {
  onPratinjau: (penerima: {
    nama: string;
    nomor: string;
  }) => Promise<PratinjauPesan>;
  onKirim: (pratinjauId: string) => Promise<void>;
  onBatal: () => Promise<void>;
  /** Pesan sedang dikirim, bisa juga dari tab lain. */
  mengirim: boolean;
  /** Percobaan sebelumnya yang tidak berhasil. */
  kiriman?: KirimanLaporan;
};

export function KartuAksi({
  onPratinjau,
  onKirim,
  onBatal,
  mengirim,
  kiriman,
}: Props) {
  const [nama, setNama] = useState("");
  const [nomor, setNomor] = useState("");
  const [pratinjau, setPratinjau] = useState<PratinjauPesan | null>(null);
  const [galat, setGalat] = useState<string | null>(null);
  const [proses, setProses] = useState<"pratinjau" | "kirim" | "batal" | null>(
    null,
  );
  const sedangKirim = mengirim || proses === "kirim";
  const sibuk = mengirim || proses !== null;

  // Pratinjau hanya berlaku untuk nama dan nomor yang sedang tertulis.
  const ubah = (simpan: (nilai: string) => void) => (nilai: string) => {
    simpan(nilai);
    setPratinjau(null);
    setGalat(null);
  };

  const lihatPratinjau = async () => {
    setProses("pratinjau");
    setGalat(null);
    try {
      setPratinjau(await onPratinjau({ nama, nomor }));
    } catch (e) {
      setGalat(e instanceof Error ? e.message : "Coba lagi.");
    } finally {
      setProses(null);
    }
  };

  const kirim = async () => {
    if (!pratinjau) return;
    setProses("kirim");
    await onKirim(pratinjau.id);
    // Setiap pratinjau hanya bisa dipakai sekali.
    setPratinjau(null);
    setProses(null);
  };

  const batal = async () => {
    setProses("batal");
    await onBatal();
    setProses(null);
  };

  const kolom =
    "w-full rounded-[10px] border border-[#DCDCD9] px-3 py-2.5 text-[13px] text-[#1A1A1A] outline-none focus:border-[#1A1A1A] disabled:bg-[#F7F7F6]";

  return (
    <div className="rounded-[14px] border border-[#ECECEA] bg-white p-4 shadow-[0_2px_8px_rgba(0,0,0,0.04)]">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-medium tracking-[0.06em] text-[#6B6B68] uppercase">
            Persetujuan Aksi
          </p>
          <h3 className="mt-1 text-[14px] font-semibold text-[#1A1A1A]">
            Kirim Laporan Lokasi
          </h3>
        </div>
        <span className="flex-none rounded-full bg-[#FFF3E8] px-2 py-1 text-[10px] font-medium text-[#C96A1A]">
          Butuh persetujuan
        </span>
      </div>

      <p className="mt-2 text-[12px] leading-5 text-[#5C5C59]">
        Kirim tautan laporan lewat WhatsApp ke mitra atau keluargamu. Tidak ada
        pesan yang dikirim sebelum kamu menekan{" "}
        <span className="font-medium text-[#1A1A1A]">Kirim</span>, dan nomornya
        tidak kami simpan setelah itu.
      </p>

      {kiriman && !sibuk && (
        <div
          role="alert"
          className="mt-3 rounded-[10px] border border-[#F2D2CF] bg-[#FDECEC] px-3 py-2 text-[12px] leading-5 text-[#5C5C59]"
        >
          <p className="font-medium text-[#1A1A1A]">
            {kiriman.hasil === "belum_pasti"
              ? "Status belum pasti"
              : "Pesan tidak terkirim"}
            {kiriman.nomor && ` (${kiriman.nomor})`}
          </p>
          <p>
            {kiriman.alasan ??
              "Periksa nomornya, atau bagikan laporan lewat tautan."}
          </p>
        </div>
      )}

      <form
        className="mt-3 space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          void lihatPratinjau();
        }}
      >
        <label className="block">
          <span className="mb-1 block text-[12px] text-[#6B6B68]">
            Nama penerima
          </span>
          <input
            value={nama}
            onChange={(e) => ubah(setNama)(e.target.value)}
            disabled={sibuk}
            required
            maxLength={40}
            autoComplete="off"
            className={kolom}
            placeholder="Budi (mitra usaha)"
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-[12px] text-[#6B6B68]">
            Nomor WhatsApp
          </span>
          <input
            value={nomor}
            onChange={(e) => ubah(setNomor)(e.target.value)}
            disabled={sibuk}
            required
            maxLength={40}
            autoComplete="off"
            className={kolom}
            placeholder="0812 3456 7890"
            inputMode="tel"
          />
        </label>
        {galat && (
          <p role="alert" className="text-[12px] leading-5 text-[#B54A3C]">
            {galat}
          </p>
        )}
        {!pratinjau && (
          <button
            type="submit"
            disabled={sibuk}
            className="inline-flex items-center gap-2 rounded-full border border-[#DCDCD9] px-4 py-2.5 text-[13px] font-medium text-[#1A1A1A] transition hover:bg-[#F7F7F6] disabled:opacity-60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
          >
            <Eye size={14} aria-hidden="true" />
            {proses === "pratinjau" ? "Menyiapkan..." : "Lihat pratinjau"}
          </button>
        )}
      </form>

      {pratinjau && (
        <div
          role="status"
          className="mt-3 rounded-[10px] bg-[#F7F7F6] p-3 text-[12px] leading-5 text-[#5C5C59]"
        >
          <p className="font-medium text-[#1A1A1A]">
            Pratinjau untuk +{pratinjau.nomor}
          </p>
          <p className="mt-1 break-words whitespace-pre-line">
            {pratinjau.pesan}
          </p>
          {pratinjau.simulasi && (
            <p className="mt-2 font-medium text-[#8A6508]">
              Mode simulasi: WhatsApp belum tersambung, jadi tidak ada pesan
              yang benar-benar dikirim.
            </p>
          )}
        </div>
      )}

      <div className="mt-4 flex items-center gap-2 border-t border-[#ECECEA] pt-4">
        <button
          type="button"
          onClick={() => void kirim()}
          disabled={sibuk || !pratinjau}
          title={pratinjau ? undefined : "Lihat pratinjau dulu"}
          className="inline-flex items-center gap-2 rounded-full bg-[#F5821F] px-4 py-2.5 text-[13px] font-medium text-white transition hover:bg-[#E47518] disabled:opacity-60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
        >
          <Send size={14} aria-hidden="true" />
          {sedangKirim ? "Mengirim..." : "Kirim"}
        </button>
        <button
          type="button"
          onClick={() => void batal()}
          disabled={sibuk}
          className="inline-flex items-center gap-2 rounded-full border border-[#DCDCD9] px-4 py-2.5 text-[13px] font-medium text-[#1A1A1A] transition hover:bg-[#F7F7F6] disabled:opacity-60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
        >
          <X size={14} aria-hidden="true" />
          Batal
        </button>
      </div>
    </div>
  );
}
