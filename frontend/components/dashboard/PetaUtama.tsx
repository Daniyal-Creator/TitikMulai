"use client";

import { useEffect, useRef, useState } from "react";
import * as maplibregl from "maplibre-gl";
import { MapPinOff } from "lucide-react";
import type {
  LayerPeta,
  SesiAnalisis,
  TitikKoordinat,
} from "@/lib/analisis-types";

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
};

const BOGOR_CENTER: [number, number] = [106.806, -6.595];

const KOMPETITOR_CONTOH: [number, number][] = [
  [106.8042, -6.5981],
  [106.8088, -6.5962],
  [106.8025, -6.5935],
  [106.8102, -6.6005],
  [106.7995, -6.5948],
  [106.8125, -6.5922],
];

const AKTIVITAS_CONTOH: [number, number][] = [
  [106.8061, -6.5898],
  [106.797, -6.601],
  [106.814, -6.5942],
  [106.7907, -6.5944],
];

const AREA_REKOMENDASI_CONTOH = {
  type: "FeatureCollection" as const,
  features: [
    {
      type: "Feature" as const,
      properties: { level: "ramai", label: "Ramai" },
      geometry: {
        type: "Polygon" as const,
        coordinates: [
          [
            [106.8015, -6.592],
            [106.8085, -6.592],
            [106.8085, -6.5865],
            [106.8015, -6.5865],
            [106.8015, -6.592],
          ],
        ],
      },
    },
    {
      type: "Feature" as const,
      properties: { level: "ramai", label: "Ramai" },
      geometry: {
        type: "Polygon" as const,
        coordinates: [
          [
            [106.7925, -6.5965],
            [106.7985, -6.5965],
            [106.7985, -6.5925],
            [106.7925, -6.5925],
            [106.7925, -6.5965],
          ],
        ],
      },
    },
    {
      type: "Feature" as const,
      properties: { level: "sedang", label: "Sedang" },
      geometry: {
        type: "Polygon" as const,
        coordinates: [
          [
            [106.809, -6.6005],
            [106.816, -6.6005],
            [106.816, -6.595],
            [106.809, -6.595],
            [106.809, -6.6005],
          ],
        ],
      },
    },
    {
      type: "Feature" as const,
      properties: { level: "sedang", label: "Sedang" },
      geometry: {
        type: "Polygon" as const,
        coordinates: [
          [
            [106.798, -6.604],
            [106.804, -6.604],
            [106.804, -6.5995],
            [106.798, -6.5995],
            [106.798, -6.604],
          ],
        ],
      },
    },
    {
      type: "Feature" as const,
      properties: { level: "sepi", label: "Sepi" },
      geometry: {
        type: "Polygon" as const,
        coordinates: [
          [
            [106.8165, -6.607],
            [106.824, -6.607],
            [106.824, -6.601],
            [106.8165, -6.601],
            [106.8165, -6.607],
          ],
        ],
      },
    },
    {
      type: "Feature" as const,
      properties: { level: "sepi", label: "Sepi" },
      geometry: {
        type: "Polygon" as const,
        coordinates: [
          [
            [106.785, -6.605],
            [106.792, -6.605],
            [106.792, -6.5995],
            [106.785, -6.5995],
            [106.785, -6.605],
          ],
        ],
      },
    },
  ],
};

function markerEl(kind: "main" | "alt" | "poi") {
  const el = document.createElement("div");
  if (kind === "main") {
    el.className = "tm-marker-main";
    el.innerHTML =
      '<div style="width:18px;height:18px;border-radius:9999px;background:#FFFFFF;border:3px solid #F5821F;box-shadow:0 2px 8px rgba(0,0,0,0.25)"></div>';
  } else if (kind === "alt") {
    el.className = "tm-marker-alt";
    el.innerHTML =
      '<div style="width:14px;height:14px;border-radius:9999px;background:#FFFFFF;border:3px solid #457CA4;box-shadow:0 2px 6px rgba(0,0,0,0.2)"></div>';
  } else {
    el.innerHTML =
      '<div style="width:10px;height:10px;border-radius:9999px;background:#8C8C88;border:2px solid #FFFFFF;box-shadow:0 1px 4px rgba(0,0,0,0.2)"></div>';
  }
  return el;
}

export function PetaUtama({ sesi, activeLayers, onPickPoint }: PetaUtamaProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markersRef = useRef<maplibregl.Marker[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    try {
      const map = new maplibregl.Map({
        container: containerRef.current,
        style: "https://tiles.openfreemap.org/styles/liberty",
        center: BOGOR_CENTER,
        zoom: 13,
        attributionControl: {},
      });

      map.addControl(
        new maplibregl.NavigationControl({ showCompass: false }),
        "top-right",
      );
      map.on("load", () => {
        setReady(true);
        // layers sumber contoh
        map.addSource("kompetitor-contoh", {
          type: "geojson",
          data: {
            type: "FeatureCollection",
            features: KOMPETITOR_CONTOH.map((c, i) => ({
              type: "Feature",
              properties: { id: i },
              geometry: { type: "Point", coordinates: c },
            })),
          },
        });
        map.addLayer({
          id: "layer-kompetitor",
          type: "circle",
          source: "kompetitor-contoh",
          paint: {
            "circle-radius": 5,
            "circle-color": "#8C8C88",
            "circle-stroke-color": "#FFFFFF",
            "circle-stroke-width": 2,
          },
          layout: { visibility: "none" },
        });

        map.addSource("aktivitas-contoh", {
          type: "geojson",
          data: {
            type: "FeatureCollection",
            features: AKTIVITAS_CONTOH.map((c, i) => ({
              type: "Feature",
              properties: { id: i },
              geometry: { type: "Point", coordinates: c },
            })),
          },
        });
        map.addLayer({
          id: "layer-aktivitas",
          type: "circle",
          source: "aktivitas-contoh",
          paint: {
            "circle-radius": 6,
            "circle-color": "#457CA4",
            "circle-stroke-color": "#FFFFFF",
            "circle-stroke-width": 2,
          },
          layout: { visibility: "none" },
        });

        // status lahan contoh (area sederhana)
        map.addSource("status-lahan-contoh", {
          type: "geojson",
          data: {
            type: "FeatureCollection",
            features: [
              {
                type: "Feature",
                properties: {
                  status: "tidak_layak",
                  nama: "Badan air (Contoh)",
                },
                geometry: {
                  type: "Polygon",
                  coordinates: [
                    [
                      [106.7955, -6.6025],
                      [106.799, -6.6025],
                      [106.799, -6.6005],
                      [106.7955, -6.6005],
                      [106.7955, -6.6025],
                    ],
                  ],
                },
              },
              {
                type: "Feature",
                properties: {
                  status: "bersyarat",
                  nama: "Area bersyarat (Contoh)",
                },
                geometry: {
                  type: "Polygon",
                  coordinates: [
                    [
                      [106.812, -6.5955],
                      [106.816, -6.5955],
                      [106.816, -6.5925],
                      [106.812, -6.5925],
                      [106.812, -6.5955],
                    ],
                  ],
                },
              },
            ],
          },
        });
        map.addLayer({
          id: "layer-status-lahan-fill",
          type: "fill",
          source: "status-lahan-contoh",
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
            "fill-opacity": 0.25,
          },
          layout: { visibility: "none" },
        });
        map.addLayer({
          id: "layer-status-lahan-line",
          type: "line",
          source: "status-lahan-contoh",
          paint: { "line-color": "#8C8C88", "line-width": 1 },
          layout: { visibility: "none" },
        });

        // jenis usaha terbaik contoh
        map.addSource("jenis-usaha-contoh", {
          type: "geojson",
          data: {
            type: "FeatureCollection",
            features: [
              {
                type: "Feature",
                properties: { jenis: "coffee_shop" },
                geometry: {
                  type: "Polygon",
                  coordinates: [
                    [
                      [106.803, -6.592],
                      [106.809, -6.592],
                      [106.809, -6.587],
                      [106.803, -6.587],
                      [106.803, -6.592],
                    ],
                  ],
                },
              },
              {
                type: "Feature",
                properties: { jenis: "kedai_makanan" },
                geometry: {
                  type: "Polygon",
                  coordinates: [
                    [
                      [106.809, -6.592],
                      [106.815, -6.592],
                      [106.815, -6.587],
                      [106.809, -6.587],
                      [106.809, -6.592],
                    ],
                  ],
                },
              },
            ],
          },
        });
        map.addLayer({
          id: "layer-jenis-usaha-fill",
          type: "fill",
          source: "jenis-usaha-contoh",
          paint: {
            "fill-color": [
              "match",
              ["get", "jenis"],
              "coffee_shop",
              "#457CA4",
              "kedai_makanan",
              "#EE8B55",
              "#CCCCCC",
            ],
            "fill-opacity": 0.2,
          },
          layout: { visibility: "none" },
        });

        // Area rekomendasi contoh (ramai/sedang/sepi)
        map.addSource("area-rekomendasi", {
          type: "geojson",
          data: AREA_REKOMENDASI_CONTOH,
        });
        map.addLayer({
          id: "layer-area-rekomendasi-fill",
          type: "fill",
          source: "area-rekomendasi",
          paint: {
            "fill-color": [
              "match",
              ["get", "level"],
              "ramai",
              "#E86A4B",
              "sedang",
              "#F2B94B",
              "sepi",
              "#7AA7C7",
              "#CCCCCC",
            ],
            "fill-opacity": 0.28,
          },
        });
        map.addLayer({
          id: "layer-area-rekomendasi-line",
          type: "line",
          source: "area-rekomendasi",
          paint: {
            "line-color": [
              "match",
              ["get", "level"],
              "ramai",
              "#D3543A",
              "sedang",
              "#D89A1E",
              "sepi",
              "#5E8FB2",
              "#999999",
            ],
            "line-width": 1.5,
          },
        });
        map.addLayer({
          id: "layer-area-rekomendasi-label",
          type: "symbol",
          source: "area-rekomendasi",
          layout: {
            "text-field": ["get", "label"],
            "text-size": 11,
            "text-font": ["Noto Sans Regular"],
          },
          paint: {
            "text-color": "#1A1A1A",
            "text-halo-color": "#FFFFFF",
            "text-halo-width": 1,
          },
        });
      });

      map.on("error", (e) => {
        // eslint-disable-next-line no-console
        console.error("MapLibre error:", e?.error ?? e);
        setError("Peta gagal dimuat. Panel hasil tetap bisa digunakan.");
      });

      map.on("click", (e: maplibregl.MapMouseEvent) => {
        onPickPoint({
          lat: e.lngLat.lat,
          lon: e.lngLat.lng,
          nama: "Titik dipilih di peta",
        });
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
      map.easeTo({
        center: [sesi.titik.lon, sesi.titik.lat],
        zoom: Math.max(map.getZoom(), 14),
        duration: 600,
      });
    }

    if (activeLayers.has("titik_alternatif") && sesi.alternatif) {
      for (const alt of sesi.alternatif) {
        const m = new maplibregl.Marker({
          element: markerEl("alt"),
          anchor: "center",
        })
          .setLngLat([alt.lon, alt.lat])
          .setPopup(
            new maplibregl.Popup({ offset: 10 }).setText(
              `${alt.nama} — ${alt.skor}/100`,
            ),
          )
          .addTo(map);
        markersRef.current.push(m);
      }
    }
  }, [sesi.titik, sesi.alternatif, activeLayers]);

  // sync layer visibility
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
    const setVis = (id: string, on: boolean) => {
      if (map.getLayer(id))
        map.setLayoutProperty(id, "visibility", on ? "visible" : "none");
    };
    setVis("layer-kompetitor", activeLayers.has("kompetitor"));
    setVis("layer-aktivitas", activeLayers.has("pusat_aktivitas"));
    setVis("layer-status-lahan-fill", activeLayers.has("status_lahan"));
    setVis("layer-status-lahan-line", activeLayers.has("status_lahan"));
    setVis("layer-jenis-usaha-fill", activeLayers.has("jenis_usaha_terbaik"));
  }, [activeLayers, ready]);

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
        © OpenStreetMap contributors · OpenFreeMap
      </div>
      <div className="pointer-events-none absolute left-3 top-3 rounded-[10px] bg-white/92 px-3 py-2 text-[11px] text-[#5C5C59] shadow-[0_2px_8px_rgba(0,0,0,0.06)]">
        Klik peta untuk memilih titik.{" "}
        <span className="text-[#8C8C88]">Contoh peta</span>
      </div>

      <div className="absolute right-3 top-14 rounded-[12px] border border-[#ECECEA] bg-white/95 p-3 shadow-[0_2px_10px_rgba(0,0,0,0.06)]">
        <p className="text-[11px] font-medium text-[#1A1A1A]">
          Monitor area (contoh)
        </p>
        <div className="mt-2 space-y-1.5 text-[11px] text-[#5C5C59]">
          <div className="flex items-center gap-2">
            <span
              className="h-3 w-3 rounded-sm border border-[#D3543A] bg-[#E86A4B]/50"
              aria-hidden="true"
            />
            <span>Ramai</span>
          </div>
          <div className="flex items-center gap-2">
            <span
              className="h-3 w-3 rounded-sm border border-[#D89A1E] bg-[#F2B94B]/60"
              aria-hidden="true"
            />
            <span>Sedang</span>
          </div>
          <div className="flex items-center gap-2">
            <span
              className="h-3 w-3 rounded-sm border border-[#5E8FB2] bg-[#7AA7C7]/60"
              aria-hidden="true"
            />
            <span>Sepi</span>
          </div>
        </div>
      </div>
    </div>
  );
}
