"use client";

import { useEffect, useRef, useState } from "react";
import * as maplibregl from "maplibre-gl";
import { MapPinOff } from "lucide-react";
import type {
  LayerPeta,
  SesiAnalisis,
  TitikAlternatif,
  TitikKoordinat,
} from "@/lib/analisis-types";
import {
  ambilSumberPeta,
  bacaBlok,
  type Blok,
  type SumberPeta,
} from "@/lib/peta-data";
import { KartuBlok } from "./KartuBlok";

// Pakai worker URL absolut agar stabil di Next/Turbopack.
const mlVersion =
  (maplibregl as unknown as { version?: string }).version ?? "6.23.1";
maplibregl.setWorkerUrl(
  `https://unpkg.com/maplibre-gl@${mlVersion}/dist/maplibre-gl-worker.mjs`,
);

type PetaUtamaProps = {
  sesi: SesiAnalisis;
  activeLayers: Set<LayerPeta>;
  onPickPoint: (titik: TitikKoordinat) => void;
  /** Titik Alternatif yang sedang disorot dari daftar. */
  fokus: TitikAlternatif | null;
};

type BlokDipilih = { blok: Blok; lat: number; lon: number };

// Lebar kartu Blok ditambah jarak tepinya.
const LEBAR_KARTU = 280;

const BOGOR_CENTER: [number, number] = [106.806, -6.595];

const KOSONG: GeoJSON.FeatureCollection = {
  type: "FeatureCollection",
  features: [],
};

// Sumber data yang dibutuhkan setiap lapisan. Data baru diambil saat dinyalakan.
const SUMBER: Partial<Record<LayerPeta, SumberPeta>> = {
  kompetitor: "lapisan/kompetitor",
  pusat_aktivitas: "lapisan/aktivitas",
  status_lahan: "blok",
  jenis_usaha_terbaik: "blok",
};

type LegendaPeta = { judul: string; isi: { warna: string; label: string }[] };

const LEGENDA: Partial<Record<LayerPeta, LegendaPeta>> = {
  status_lahan: {
    judul: "Status Lahan (estimasi)",
    isi: [
      { warna: "#7BC47F", label: "Layak" },
      { warna: "#F2C94C", label: "Layak bersyarat" },
      { warna: "#D96C5A", label: "Tidak layak" },
    ],
  },
  jenis_usaha_terbaik: {
    judul: "Jenis Usaha terbaik",
    isi: [
      { warna: "#457CA4", label: "Coffee shop" },
      { warna: "#EE8B55", label: "Kedai makanan" },
      { warna: "#A9A3C9", label: "Setara" },
      { warna: "#CCCCCC", label: "Tidak dinilai" },
    ],
  },
};

const adaLapisanBlok = (layers: Set<LayerPeta>) =>
  layers.has("status_lahan") || layers.has("jenis_usaha_terbaik");

function markerEl(kind: "main" | "alt", nomor = 0) {
  const el = document.createElement("div");
  if (kind === "main") {
    el.className = "tm-marker-main";
    el.innerHTML =
      '<div style="width:18px;height:18px;border-radius:9999px;background:#FFFFFF;border:3px solid #F5821F;box-shadow:0 2px 8px rgba(0,0,0,0.25)"></div>';
  } else {
    // Nomornya sama dengan urutan di daftar Titik Alternatif.
    el.className =
      "tm-marker-alt flex h-6 w-6 cursor-pointer items-center justify-center rounded-full border-2 border-white bg-[#457CA4] text-[12px] font-semibold text-white shadow-md";
    el.textContent = String(nomor);
  }
  return el;
}

export function PetaUtama({
  sesi,
  activeLayers,
  onPickPoint,
  fokus,
}: PetaUtamaProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markersRef = useRef<maplibregl.Marker[]>([]);
  const [error, setError] = useState<string | null>(null);
  // Peta yang gayanya sudah selesai dimuat. Halaman yang dibuka kembali membuat peta baru,
  // jadi yang dibandingkan petanya, bukan sekadar benar atau salah.
  const [petaSiap, setPetaSiap] = useState<maplibregl.Map | null>(null);
  const [gagalMuat, setGagalMuat] = useState(false);
  const [blokDipilih, setBlokDipilih] = useState<BlokDipilih | null>(null);
  const termuatRef = useRef(new Set<SumberPeta>());
  const lapisanRef = useRef(activeLayers);
  // Peta dibuat sekali, jadi klik membaca fungsi terbaru lewat ref.
  const pilihTitikRef = useRef(onPickPoint);
  useEffect(() => {
    pilihTitikRef.current = onPickPoint;
  }, [onPickPoint]);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    const termuat = termuatRef.current;
    try {
      const map = new maplibregl.Map({
        container: containerRef.current,
        style: "https://tiles.openfreemap.org/styles/liberty",
        center: BOGOR_CENTER,
        zoom: 13,
        // Atribusi ditulis sendiri di bawah peta supaya selalu terlihat penuh.
        attributionControl: false,
      });

      map.addControl(
        new maplibregl.NavigationControl({ showCompass: false }),
        "top-right",
      );
      map.on("load", () => {
        for (const sumber of new Set(Object.values(SUMBER))) {
          map.addSource(sumber, { type: "geojson", data: KOSONG });
        }
        map.addLayer({
          id: "layer-status-lahan-fill",
          type: "fill",
          source: "blok",
          paint: {
            "fill-color": [
              "match",
              ["get", "status"],
              "tidak_layak",
              "#D96C5A",
              "bersyarat",
              "#F2C94C",
              "#7BC47F",
            ],
            "fill-opacity": 0.45,
          },
          layout: { visibility: "none" },
        });
        map.addLayer({
          id: "layer-jenis-usaha-fill",
          type: "fill",
          source: "blok",
          paint: {
            "fill-color": [
              "match",
              ["get", "jenis_terbaik"],
              "coffee_shop",
              "#457CA4",
              "kedai_makanan",
              "#EE8B55",
              "setara",
              "#A9A3C9",
              "#CCCCCC",
            ],
            "fill-opacity": 0.45,
          },
          layout: { visibility: "none" },
        });
        map.addLayer({
          id: "layer-blok-line",
          type: "line",
          source: "blok",
          paint: { "line-color": "#FFFFFF", "line-width": 0.6 },
          layout: { visibility: "none" },
        });
        map.addLayer({
          id: "layer-blok-dipilih",
          type: "line",
          source: "blok",
          filter: ["==", ["get", "kode"], ""],
          paint: { "line-color": "#1A1A1A", "line-width": 2.5 },
        });
        map.addLayer({
          id: "layer-aktivitas",
          type: "circle",
          source: "lapisan/aktivitas",
          paint: {
            "circle-radius": 5,
            "circle-color": "#457CA4",
            "circle-stroke-color": "#FFFFFF",
            "circle-stroke-width": 1.5,
          },
          layout: { visibility: "none" },
        });
        map.addLayer({
          id: "layer-kompetitor",
          type: "circle",
          source: "lapisan/kompetitor",
          paint: {
            "circle-radius": 4.5,
            "circle-color": "#5C5C59",
            "circle-stroke-color": "#FFFFFF",
            "circle-stroke-width": 1.5,
          },
          layout: { visibility: "none" },
        });
        setPetaSiap(map);
      });

      map.on("error", (e) => {
        // eslint-disable-next-line no-console
        console.error("MapLibre error:", e?.error ?? e);
        // Satu tile yang gagal tidak boleh menghapus seluruh peta.
        if (!map.getStyle()) {
          setError("Peta gagal dimuat. Panel hasil tetap bisa digunakan.");
        }
      });

      map.on("click", (e: maplibregl.MapMouseEvent) => {
        const [fitur] = adaLapisanBlok(lapisanRef.current)
          ? map.queryRenderedFeatures(e.point, {
              layers: ["layer-status-lahan-fill", "layer-jenis-usaha-fill"],
            })
          : [];
        if (fitur) {
          setBlokDipilih({
            blok: bacaBlok(fitur.properties),
            lat: e.lngLat.lat,
            lon: e.lngLat.lng,
          });
          // Kartu Blok berada di kanan, jadi geser peta bila Blok akan tertutup.
          const kiriKartu = map.getContainer().clientWidth - LEBAR_KARTU;
          if (e.point.x > kiriKartu) {
            map.panBy([e.point.x - kiriKartu / 2, 0], { duration: 400 });
          }
          return;
        }
        pilihTitikRef.current({ lat: e.lngLat.lat, lon: e.lngLat.lng });
      });

      mapRef.current = map;
    } catch {
      setTimeout(() => {
        setError("Peta gagal dimuat. Panel hasil tetap bisa digunakan.");
      }, 0);
    }

    return () => {
      markersRef.current.forEach((m) => m.remove());
      markersRef.current = [];
      mapRef.current?.remove();
      mapRef.current = null;
      termuat.clear();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // sync markers
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];

    if (sesi.titik) {
      const main = new maplibregl.Marker({
        element: markerEl("main"),
        anchor: "center",
      })
        .setLngLat([sesi.titik.lon, sesi.titik.lat])
        .addTo(map);
      markersRef.current.push(main);
    }

    if (activeLayers.has("titik_alternatif") && sesi.alternatif) {
      for (const [i, alt] of sesi.alternatif.entries()) {
        const m = new maplibregl.Marker({
          element: markerEl("alt", i + 1),
          anchor: "center",
        })
          .setLngLat([alt.lon, alt.lat])
          .setPopup(
            new maplibregl.Popup({ offset: 10 }).setText(
              `${i + 1}. ${alt.nama}: ${alt.skor}/100`,
            ),
          )
          .addTo(map);
        markersRef.current.push(m);
      }
    }
  }, [sesi.titik, sesi.alternatif, activeLayers]);

  // Kamera hanya bergerak saat Titik atau hasilnya berubah, bukan saat lapisan diubah.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !sesi.titik) return;
    const pusat: [number, number] = [sesi.titik.lon, sesi.titik.lat];
    if (!sesi.alternatif?.length) {
      map.easeTo({
        center: pusat,
        zoom: Math.max(map.getZoom(), 14),
        duration: 600,
      });
      return;
    }
    const batas = new maplibregl.LngLatBounds(pusat, pusat);
    for (const alt of sesi.alternatif) batas.extend([alt.lon, alt.lat]);
    map.fitBounds(batas, { padding: 70, maxZoom: 15, duration: 600 });
  }, [sesi.titik, sesi.alternatif]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !fokus) return;
    map.flyTo({ center: [fokus.lon, fokus.lat], zoom: 16, duration: 800 });
  }, [fokus]);

  // sync layer visibility
  useEffect(() => {
    const map = mapRef.current;
    if (!map || petaSiap !== map) return;
    const setVis = (id: string, on: boolean) => {
      if (map.getLayer(id))
        map.setLayoutProperty(id, "visibility", on ? "visible" : "none");
    };
    setVis("layer-kompetitor", activeLayers.has("kompetitor"));
    setVis("layer-aktivitas", activeLayers.has("pusat_aktivitas"));
    setVis("layer-status-lahan-fill", activeLayers.has("status_lahan"));
    setVis("layer-jenis-usaha-fill", activeLayers.has("jenis_usaha_terbaik"));
    setVis("layer-blok-line", adaLapisanBlok(activeLayers));
  }, [activeLayers, petaSiap]);

  // Ambil data asli saat lapisannya pertama kali dinyalakan.
  useEffect(() => {
    lapisanRef.current = activeLayers;
    const map = mapRef.current;
    if (!map || petaSiap !== map) return;
    const perlu = new Set(
      [...activeLayers].flatMap((lapisan) => SUMBER[lapisan] ?? []),
    );
    for (const sumber of perlu) {
      if (termuatRef.current.has(sumber)) continue;
      termuatRef.current.add(sumber);
      ambilSumberPeta(sumber)
        .then((data) => {
          map.getSource<maplibregl.GeoJSONSource>(sumber)?.setData(data);
          setGagalMuat(false);
        })
        .catch((galat) => {
          console.error("Data peta gagal dimuat:", galat);
          // Dihapus dari daftar supaya bisa dicoba lagi.
          termuatRef.current.delete(sumber);
          setGagalMuat(true);
        });
    }
  }, [activeLayers, petaSiap]);

  // Kompetitor yang ditampilkan mengikuti Jenis Usaha yang sedang dinilai.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || petaSiap !== map) return;
    map.setFilter(
      "layer-kompetitor",
      sesi.jenisUsaha ? ["==", ["get", "jenis_usaha"], sesi.jenisUsaha] : null,
    );
  }, [sesi.jenisUsaha, petaSiap]);

  // Garis tepi menandai Blok yang ringkasannya sedang dibuka.
  const blokTampil = adaLapisanBlok(activeLayers) ? blokDipilih : null;
  useEffect(() => {
    const map = mapRef.current;
    if (!map || petaSiap !== map) return;
    map.setFilter("layer-blok-dipilih", [
      "==",
      ["get", "kode"],
      blokTampil?.blok.kode ?? "",
    ]);
  }, [blokTampil, petaSiap]);

  const legenda = [...activeLayers].flatMap((l) => LEGENDA[l] ?? []);

  if (error) {
    return (
      <div className="flex h-full min-h-[420px] items-center justify-center bg-[#F0EFEB] p-8">
        <div className="max-w-sm rounded-[16px] border border-[#ECECEA] bg-white p-6 text-center shadow-[0_2px_10px_rgba(0,0,0,0.04)]">
          <MapPinOff
            size={28}
            className="mx-auto text-[#8C8C88]"
            aria-hidden="true"
          />
          <p className="mt-3 text-[14px] font-medium text-[#1A1A1A]">
            Peta tidak tersedia
          </p>
          <p className="mt-2 text-[13px] leading-6 text-[#8C8C88]">
            {error} Kamu masih bisa melihat panel hasil dan log analisis.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative h-full min-h-[420px] w-full">
      <div ref={containerRef} className="h-full w-full" />
      <div className="pointer-events-none absolute bottom-2 left-2 rounded bg-white/90 px-2 py-1 text-[10px] text-[#666] shadow-sm">
        © OpenStreetMap contributors · OpenMapTiles · OpenFreeMap
      </div>
      <div className="pointer-events-none absolute left-3 top-3 rounded-[10px] bg-white/92 px-3 py-2 text-[11px] text-[#5C5C59] shadow-[0_2px_8px_rgba(0,0,0,0.06)]">
        {adaLapisanBlok(activeLayers)
          ? "Klik Blok untuk melihat ringkasannya."
          : "Klik peta untuk memilih titik."}
      </div>

      {!blokTampil && (legenda.length > 0 || gagalMuat) && (
        <div className="absolute right-3 top-24 max-w-[180px] rounded-[12px] border border-[#ECECEA] bg-white/95 p-3 text-[11px] text-[#5C5C59] shadow-[0_2px_10px_rgba(0,0,0,0.06)]">
          {legenda.map(({ judul, isi }) => (
            <div key={judul}>
              <p className="font-medium text-[#1A1A1A]">{judul}</p>
              <ul className="mt-2 space-y-1.5">
                {isi.map(({ warna, label }) => (
                  <li key={label} className="flex items-center gap-2">
                    <span
                      className="h-3 w-3 rounded-sm opacity-70"
                      style={{ background: warna }}
                      aria-hidden="true"
                    />
                    <span>{label}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          {gagalMuat && (
            <p role="alert" className="mt-2 text-[#B54A3C]">
              Data peta gagal dimuat. Matikan lalu nyalakan lagi lapisannya.
            </p>
          )}
        </div>
      )}

      {blokTampil && (
        <KartuBlok
          blok={blokTampil.blok}
          onTutup={() => setBlokDipilih(null)}
          onPilih={() => {
            onPickPoint({
              lat: blokTampil.lat,
              lon: blokTampil.lon,
              nama: `Blok ${blokTampil.blok.kode}, ${blokTampil.blok.kelurahan}`,
            });
            setBlokDipilih(null);
          }}
        />
      )}
    </div>
  );
}
