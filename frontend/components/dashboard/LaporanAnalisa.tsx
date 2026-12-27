import Link from "next/link";
import {
  ArrowLeft,
  BarChart3,
  Building2,
  Download,
  ExternalLink,
  LayoutDashboard,
  MapPin,
  Trophy,
  Users,
} from "lucide-react";
import type { SesiAnalisis } from "@/lib/analisis-types";
import { formatAngka, formatRupiah, formatSkor } from "@/lib/analisis-machine";
import { PieChartFaktor } from "./PieChartFaktor";

type Props = {
  sesi: SesiAnalisis;
  id: string;
  dibuat?: string;
  penjelasan?: string | null;
  catatan?: string[] | null;
};

function formatTanggal(iso?: string) {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(d);
}

function labelDayaTarik(nilai: string) {
  const map: Record<string, string> = {
    kecil: "Kecil",
    sedang: "Sedang",
    besar: "Besar",
  };
  return map[nilai] ?? nilai;
}

// Sama dengan label dari server. Label yang tidak dikenal tampil netral.
const WARNA_LABEL: Record<string, string> = {
  "Sangat cocok": "bg-[#EDF7F0] text-[#2E7D4F]",
  Cocok: "bg-[#EDF7F0] text-[#2E7D4F]",
  "Cocok dengan catatan": "bg-[#FFF8E7] text-[#8A6508]",
  "Kurang cocok": "bg-[#FDECEC] text-[#B54A3C]",
};

export function LaporanAnalisa({
  sesi,
  id,
  dibuat,
  penjelasan,
  catatan,
}: Props) {
  const tanggal = formatTanggal(dibuat);
  const kompetitor = sesi.jumlahKompetitor;
  const populasiSiang = sesi.faktor?.find(
    (f) => f.kunci === "aktivitas",
  )?.nilaiMentah;
  const catatanList = (catatan ?? []).filter(
    (c) => typeof c === "string" && c.trim().length > 0,
  );

  const metrik = [
    {
      label: "Skor Lokasi",
      value: sesi.skor != null ? `${formatSkor(sesi.skor)}` : "-",
      sub: sesi.labelSkor ?? "Belum ada label",
      icon: BarChart3,
      iconBg: "bg-[#4CAF7A]",
    },
    {
      label: "Peringkat Kota",
      value:
        sesi.peringkatKota != null
          ? `Lebih cocok dari ${sesi.peringkatKota}% titik lain`
          : "-",
      sub: "Untuk jenis usaha sama",
      icon: Trophy,
      iconBg: "bg-[#8B6FD6]",
    },
    {
      label: "Kompetitor",
      value: kompetitor != null ? `${formatAngka(kompetitor)} usaha` : "-",
      sub: "Usaha sejenis dalam radius analisis",
      icon: Building2,
      iconBg: "bg-[#4A90C8]",
    },
    {
      label: "Populasi Siang",
      value:
        populasiSiang != null ? `${formatAngka(populasiSiang)} orang` : "-",
      sub: `Estimasi dalam radius ${formatAngka(sesi.rencana?.radiusAnalisisM ?? 1000)} m`,
      icon: Users,
      iconBg: "bg-[#E07A9A]",
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/dashboard/laporan"
          className="inline-flex items-center gap-2 text-[13px] font-medium text-[#5C5C59] hover:text-[#1A1A1A] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
        >
          <ArrowLeft size={16} aria-hidden="true" />
          Kembali ke daftar laporan
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={`/dashboard?sesi=${id}`}
            className="inline-flex items-center gap-2 rounded-full border border-[#DCDCD9] bg-white px-4 py-2 text-[12px] font-medium text-[#1A1A1A] transition hover:bg-[#F7F7F6] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
          >
            <LayoutDashboard size={14} aria-hidden="true" />
            Buka di dashboard
          </Link>
          {sesi.laporan && (
            <>
              <a
                href={`${sesi.laporan}?unduh=1`}
                className="inline-flex items-center gap-2 rounded-full bg-[#F5821F] px-4 py-2 text-[12px] font-medium text-white transition hover:bg-[#E47518] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
              >
                <Download size={14} aria-hidden="true" />
                Unduh PDF
              </a>
              <a
                href={sesi.laporan}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-full border border-[#DCDCD9] bg-white px-4 py-2 text-[12px] font-medium text-[#1A1A1A] transition hover:bg-[#F7F7F6] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
              >
                <ExternalLink size={14} aria-hidden="true" />
                Buka PDF
              </a>
            </>
          )}
        </div>
      </div>

      <header className="rounded-[16px] border border-[#ECECEA] bg-white p-6 shadow-[0_2px_8px_rgba(0,0,0,0.04)]">
        <p className="text-[11px] font-medium tracking-[0.08em] text-[#8C8C88] uppercase">
          Laporan Analisa Lokasi
        </p>
        <div className="mt-3 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <h1 className="text-[28px] font-semibold tracking-tight text-[#1A1A1A]">
              {sesi.nama}
            </h1>
            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-[13px] text-[#5C5C59]">
              {sesi.titik?.nama && (
                <span className="inline-flex items-center gap-1.5">
                  <MapPin
                    size={14}
                    className="text-[#8C8C88]"
                    aria-hidden="true"
                  />
                  {sesi.titik.nama}
                </span>
              )}
              {tanggal && <span>Dibuat {tanggal}</span>}
            </div>
            {sesi.brief && (
              <p className="mt-3 text-[13px] leading-6 text-[#5C5C59]">
                <span className="font-medium text-[#1A1A1A]">Brief: </span>
                {sesi.brief}
              </p>
            )}
          </div>
          <div className="flex-none rounded-[14px] border border-[#ECECEA] bg-[#FAFAF9] px-5 py-4 text-left sm:text-right">
            <p className="text-[11px] font-medium tracking-[0.04em] text-[#8C8C88] uppercase">
              Skor kecocokan
            </p>
            <p className="mt-1 text-[32px] font-semibold leading-none text-[#1A1A1A]">
              {sesi.skor != null ? sesi.skor : "-"}
              <span className="text-[16px] font-medium text-[#8C8C88]">
                /100
              </span>
            </p>
            {sesi.labelSkor && (
              <p
                className={`mt-2 inline-flex rounded-full px-2.5 py-1 text-[11px] font-medium ${WARNA_LABEL[sesi.labelSkor] ?? "bg-[#F0F0EE] text-[#5C5C59]"}`}
              >
                {sesi.labelSkor}
              </p>
            )}
          </div>
        </div>
        {penjelasan && (
          <div className="mt-5 border-t border-[#F0F0EE] pt-4">
            <p className="text-[13px] leading-7 text-[#5C5C59]">{penjelasan}</p>
          </div>
        )}
      </header>

      <section aria-label="Ringkasan metrik">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {metrik.map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.label}
                className="rounded-[14px] border border-[#ECECEA] bg-white p-4 shadow-[0_2px_8px_rgba(0,0,0,0.04)]"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[12px] text-[#8C8C88]">{card.label}</p>
                    <p className="mt-2 text-[14px] font-semibold leading-5 text-[#1A1A1A]">
                      {card.value}
                    </p>
                    <p className="mt-1 text-[11px] text-[#8C8C88]">
                      {card.sub}
                    </p>
                  </div>
                  <div
                    className={`flex h-9 w-9 flex-none items-center justify-center rounded-[10px] ${card.iconBg}`}
                  >
                    <Icon size={18} className="text-white" aria-hidden="true" />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,420px)_minmax(0,1fr)]">
        <PieChartFaktor faktor={sesi.faktor ?? []} skorTotal={sesi.skor} />

        <div className="rounded-[14px] border border-[#ECECEA] bg-white p-4 shadow-[0_2px_8px_rgba(0,0,0,0.04)]">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-[13px] font-medium text-[#1A1A1A]">
                Rincian 6 Faktor
              </p>
              <p className="mt-0.5 text-[11px] text-[#8C8C88]">
                Nilai tiap faktor dibanding blok lain
              </p>
            </div>
          </div>
          <div className="mt-4 space-y-4">
            {(sesi.faktor ?? []).map((f) => (
              <div key={f.kunci}>
                <div className="flex items-center justify-between gap-3 text-[12px]">
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="truncate text-[#5C5C59]">{f.label}</span>
                    {f.estimasi && (
                      <span className="flex-none rounded bg-[#F7F7F6] px-1.5 py-0.5 text-[10px] text-[#8C8C88]">
                        Estimasi
                      </span>
                    )}
                  </div>
                  <span className="flex-none font-medium text-[#1A1A1A]">
                    {f.persentil}
                    <span className="font-normal text-[#8C8C88]">/100</span>
                  </span>
                </div>
                <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-[#EFEFED]">
                  <div
                    className="h-full rounded-full bg-[#457CA4]"
                    style={{
                      width: `${Math.max(0, Math.min(100, f.persentil))}%`,
                    }}
                  />
                </div>
                {f.keterangan && (
                  <p className="mt-1 text-[11px] leading-5 text-[#5C5C59]">
                    {f.keterangan}
                  </p>
                )}
                <p className="mt-1 text-[10px] text-[#6B6B68]">
                  Kontribusi {f.kontribusi.toFixed(1).replace(".", ",")} · Bobot{" "}
                  {formatAngka(f.bobot)}% · Sumber: {f.sumber}
                </p>
              </div>
            ))}
            {(sesi.faktor ?? []).length === 0 && (
              <p className="text-[13px] text-[#5C5C59]">
                Data faktor belum tersedia.
              </p>
            )}
          </div>
        </div>
      </section>

      {sesi.alternatif && sesi.alternatif.length > 0 && (
        <section className="rounded-[14px] border border-[#ECECEA] bg-white p-4 shadow-[0_2px_8px_rgba(0,0,0,0.04)]">
          <p className="text-[13px] font-medium text-[#1A1A1A]">
            Titik alternatif
          </p>
          <p className="mt-0.5 text-[11px] text-[#8C8C88]">
            Lokasi lain di sekitar area analisis yang juga layak dipertimbangkan
          </p>
          <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
            {sesi.alternatif.map((a) => (
              <div
                key={a.id}
                className="rounded-[12px] border border-[#F0F0EE] bg-[#FAFAF9] p-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-medium text-[#1A1A1A]">
                      {a.nama}
                    </p>
                    <p className="mt-1 text-[11px] text-[#8C8C88]">
                      Jarak {formatAngka(Math.round(a.jarakM))} m · Status{" "}
                      {a.statusLahan === "layak" ? "Layak" : "Bersyarat"}
                    </p>
                  </div>
                  <span className="flex-none rounded-full bg-white px-2.5 py-1 text-[11px] font-medium text-[#1A1A1A] border border-[#ECECEA]">
                    {a.skor}/100
                  </span>
                </div>
                <p className="mt-3 text-[12px] leading-6 text-[#5C5C59]">
                  {a.alasan}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {sesi.omzet && (
        <section className="rounded-[14px] border border-[#ECECEA] bg-white p-4 shadow-[0_2px_8px_rgba(0,0,0,0.04)]">
          <p className="text-[13px] font-medium text-[#1A1A1A]">
            Estimasi omzet
          </p>
          <p className="mt-0.5 text-[11px] text-[#8C8C88]">
            Perkiraan kasar berdasarkan asumsi; bukan jaminan hasil usaha
          </p>
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
            {[
              { label: "Pesimis", nilai: sesi.omzet.pesimis },
              { label: "Moderat", nilai: sesi.omzet.moderat },
              { label: "Optimis", nilai: sesi.omzet.optimis },
            ].map((o) => (
              <div
                key={o.label}
                className="rounded-[12px] border border-[#F0F0EE] bg-[#FAFAF9] p-4"
              >
                <p className="text-[11px] font-medium tracking-[0.04em] text-[#8C8C88] uppercase">
                  {o.label}
                </p>
                <p className="mt-2 text-[18px] font-semibold text-[#1A1A1A]">
                  {formatRupiah(o.nilai)}
                </p>
                <p className="mt-1 text-[11px] text-[#8C8C88]">per bulan</p>
              </div>
            ))}
          </div>
          <div className="mt-4 grid grid-cols-1 gap-3 border-t border-[#F0F0EE] pt-4 text-[12px] text-[#5C5C59] sm:grid-cols-2">
            <p>
              <span className="font-medium text-[#1A1A1A]">
                Estimasi transaksi:
              </span>{" "}
              {formatAngka(sesi.omzet.transaksiHari)} transaksi/hari
            </p>
            {sesi.alasanDayaTarik && (
              <p>
                <span className="font-medium text-[#1A1A1A]">Daya tarik:</span>{" "}
                {sesi.alasanDayaTarik}
              </p>
            )}
          </div>
          {sesi.asumsi && (
            <div className="mt-4 rounded-[12px] bg-[#F7F7F6] p-4">
              <p className="text-[12px] font-medium text-[#1A1A1A]">
                Asumsi yang dipakai
              </p>
              <ul className="mt-2 space-y-1.5 text-[12px] leading-6 text-[#5C5C59]">
                <li>
                  Daya tarik lokasi: {labelDayaTarik(sesi.asumsi.dayaTarik)}
                </li>
                <li>
                  Porsi siang:{" "}
                  {formatAngka(Math.round(sesi.asumsi.porsiSiang * 100))}%
                </li>
                <li>
                  Belanja per orang: {formatRupiah(sesi.asumsi.belanjaPerOrang)}
                </li>
                <li>
                  Harga per transaksi:{" "}
                  {formatRupiah(sesi.asumsi.hargaPerTransaksi)}
                </li>
              </ul>
            </div>
          )}
        </section>
      )}

      {catatanList.length > 0 && (
        <section className="rounded-[14px] border border-[#ECECEA] bg-white p-4 shadow-[0_2px_8px_rgba(0,0,0,0.04)]">
          <p className="text-[13px] font-medium text-[#1A1A1A]">
            Catatan keterbatasan
          </p>
          <ul className="mt-3 space-y-2 text-[12px] leading-6 text-[#5C5C59]">
            {catatanList.map((c, i) => (
              <li key={i} className="flex gap-2">
                <span
                  className="mt-[7px] h-1.5 w-1.5 flex-none rounded-full bg-[#C9C9C5]"
                  aria-hidden="true"
                />
                <span>{c}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <p className="text-[11px] leading-5 text-[#8C8C88]">
        Skor menunjukkan kecocokan relatif dibanding titik lain di Kota Bogor,
        bukan jaminan keberhasilan usaha.
      </p>
    </div>
  );
}
