import { BarChart3, Building2, Trophy, Users } from "lucide-react";
import type { SesiAnalisis } from "@/lib/analisis-types";
import { formatAngka, formatSkor } from "@/lib/analisis-machine";

type StatCardsProps = {
  sesi: SesiAnalisis;
  visible: boolean;
};

export function StatCards({ sesi, visible }: StatCardsProps) {
  if (!visible) return null;

  const kompetitor = sesi.jumlahKompetitor;
  const populasiSiang = sesi.faktor?.find(
    (f) => f.kunci === "aktivitas",
  )?.nilaiMentah;

  const cards = [
    {
      label: "Skor Kecocokan",
      value:
        sesi.skor != null
          ? `${formatSkor(sesi.skor)} · ${sesi.labelSkor ?? ""}`
          : "-",
      sub: "Relatif terhadap titik lain, bukan peluang sukses",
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
      sub: "Usaha sejenis dalam radius 500 m",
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
    <div className="flex gap-3 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden @3xl:grid @3xl:grid-cols-4 @3xl:overflow-visible">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.label}
            className="min-w-[220px] rounded-[14px] border border-[#ECECEA] bg-white p-4 shadow-[0_2px_8px_rgba(0,0,0,0.04)] @3xl:min-w-0"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[12px] text-[#8C8C88]">{card.label}</p>
                <p className="mt-2 text-[14px] font-semibold leading-5 text-[#1A1A1A]">
                  {card.value}
                </p>
                <p className="mt-1 text-[11px] text-[#8C8C88]">{card.sub}</p>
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
  );
}
