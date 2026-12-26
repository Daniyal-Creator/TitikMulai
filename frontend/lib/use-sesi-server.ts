"use client";

import {
  useCallback,
  useEffect,
  useRef,
  type Dispatch,
  type SetStateAction,
} from "react";
import { dariServer, namaSesi, tambahLog } from "./analisis-machine";
import type { SesiAnalisis, StatusSesi } from "./analisis-types";
import { bacaKejadian, GalatApi, lihatSesi, type SesiBaru } from "./api";
import { hapusRiwayat, simpanRiwayat } from "./penyimpanan";

const STATUS_KERJA = new Set<StatusSesi>([
  "menyusun_rencana",
  "menganalisis",
  "membuat_laporan",
  "mengirim",
]);
const BATAS_GAGAL = 6;

const tunggu = (ms: number) =>
  new Promise((selesai) => setTimeout(selesai, ms));

/** Mengikuti sesi di server sampai agen berhenti, dan menyambung ulang bila terputus. */
export function useSesiServer(
  setSesi: Dispatch<SetStateAction<SesiAnalisis>>,
  onTerputus: (hilang: boolean) => void,
) {
  const batalRef = useRef<AbortController | null>(null);
  useEffect(() => () => batalRef.current?.abort(), []);

  const berhenti = useCallback(() => batalRef.current?.abort(), []);
  const ikuti = useCallback(
    async ({ id, token }: SesiBaru) => {
      const akses = { id, token };
      batalRef.current?.abort();
      const batal = new AbortController();
      batalRef.current = batal;
      let sejak = 0;
      let gagal = 0;
      while (!batal.signal.aborted) {
        try {
          await bacaKejadian(akses, sejak, batal.signal, (kejadian) => {
            sejak = kejadian.id;
            setSesi((prev) =>
              prev.id === akses.id
                ? { ...prev, log: tambahLog(prev.log, kejadian) }
                : prev,
            );
          });
          const server = await lihatSesi(akses);
          if (batal.signal.aborted) return;
          sejak = server.kejadian.at(-1)?.id ?? sejak;
          setSesi((prev) => dariServer(prev, server));
          simpanRiwayat({
            ...akses,
            nama: namaSesi(server),
            dibuat: server.dibuat,
          });
          if (!STATUS_KERJA.has(server.status)) return;
          gagal = 0;
        } catch (galat) {
          if (batal.signal.aborted) return;
          if (galat instanceof GalatApi && galat.kode === "SESI_TIDAK_ADA") {
            hapusRiwayat(akses.id);
            onTerputus(true);
            return;
          }
          gagal += 1;
          if (gagal >= BATAS_GAGAL) {
            onTerputus(false);
            return;
          }
          await tunggu(1000 * gagal);
        }
      }
    },
    [setSesi, onTerputus],
  );
  return { ikuti, berhenti };
}
