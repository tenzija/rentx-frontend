"use client";

import * as React from "react";
import { MapPin } from "lucide-react";
import { useTheme } from "next-themes";
import type { Map as MapLibreMap, Marker as MapLibreMarker, StyleSpecification } from "maplibre-gl";

type ItemLocationMapProps = {
  title: string;
  latitude: number;
  longitude: number;
  streetLabel: string;
  areaLabel: string;
  isPlaceholder?: boolean;
};

const OSM_ATTRIBUTION_LABEL = "Map data OpenStreetMap contributors, basemap CARTO";

function mapStyle(theme: "light" | "dark"): StyleSpecification {
  const tileVariant = theme === "dark" ? "dark_all" : "light_all";
  return {
    version: 8,
    sources: {
      carto: {
        type: "raster",
        tiles: [
          `https://a.basemaps.cartocdn.com/${tileVariant}/{z}/{x}/{y}.png`,
          `https://b.basemaps.cartocdn.com/${tileVariant}/{z}/{x}/{y}.png`,
          `https://c.basemaps.cartocdn.com/${tileVariant}/{z}/{x}/{y}.png`,
          `https://d.basemaps.cartocdn.com/${tileVariant}/{z}/{x}/{y}.png`,
        ],
        tileSize: 256,
      },
    },
    layers: [
      {
        id: "carto-raster",
        type: "raster",
        source: "carto",
      },
    ],
  };
}

function formatCoord(value: number) {
  return value.toFixed(5);
}

export default function ItemLocationMap({
  title,
  latitude,
  longitude,
  streetLabel,
  areaLabel,
  isPlaceholder = false,
}: ItemLocationMapProps) {
  const { resolvedTheme } = useTheme();
  const effectiveTheme: "light" | "dark" = resolvedTheme === "dark" ? "dark" : "light";
  const mapContainerRef = React.useRef<HTMLDivElement | null>(null);
  const mapRef = React.useRef<MapLibreMap | null>(null);
  const markerRef = React.useRef<MapLibreMarker | null>(null);
  const [isReady, setIsReady] = React.useState(false);
  const [hasError, setHasError] = React.useState(false);

  React.useEffect(() => {
    const container = mapContainerRef.current;
    if (!container) return;

    let isActive = true;
    let localMap: MapLibreMap | null = null;
    let localMarker: MapLibreMarker | null = null;
    let resizeObserver: ResizeObserver | null = null;
    let resizeRafId = 0;

    function scheduleMapResize() {
      if (!localMap) return;
      if (resizeRafId) cancelAnimationFrame(resizeRafId);
      resizeRafId = requestAnimationFrame(() => {
        localMap?.resize();
      });
    }

    async function initMap() {
      try {
        const maplibregl = (await import("maplibre-gl")).default;
        if (!isActive || !mapContainerRef.current) return;

        const map = new maplibregl.Map({
          container: mapContainerRef.current,
          style: mapStyle(effectiveTheme),
          center: [longitude, latitude],
          zoom: 14.2,
          minZoom: 11,
          maxZoom: 18,
          pitch: 38,
          bearing: -12,
          attributionControl: false,
          canvasContextAttributes: {
            antialias: true,
          },
        });

        map.dragRotate.disable();
        map.touchZoomRotate.disableRotation();

        const markerElement = document.createElement("div");
        markerElement.className = "rx-map-marker";
        const marker = new maplibregl.Marker({
          element: markerElement,
          anchor: "center",
        })
          .setLngLat([longitude, latitude])
          .addTo(map);

        map.once("load", () => {
          if (!isActive) return;
          scheduleMapResize();
          setIsReady(true);
        });

        localMap = map;
        localMarker = marker;
        mapRef.current = map;
        markerRef.current = marker;

        scheduleMapResize();

        resizeObserver = new ResizeObserver(() => {
          scheduleMapResize();
        });
        resizeObserver.observe(mapContainerRef.current);
        window.addEventListener("resize", scheduleMapResize, { passive: true });
      } catch {
        if (!isActive) return;
        setHasError(true);
      }
    }

    setHasError(false);
    setIsReady(false);
    void initMap();

    return () => {
      isActive = false;
      if (resizeRafId) cancelAnimationFrame(resizeRafId);
      window.removeEventListener("resize", scheduleMapResize);
      resizeObserver?.disconnect();
      localMarker?.remove();
      localMap?.remove();
      markerRef.current = null;
      mapRef.current = null;
    };
  }, [effectiveTheme, latitude, longitude]);

  return (
    <div className="rx-card overflow-hidden">
      <div className="relative h-[280px] w-full overflow-hidden rounded-2xl sm:h-[340px]">
        <div
          ref={mapContainerRef}
          className="rx-map-root absolute inset-0 h-full w-full"
          aria-label={`${title} location map`}
        />

        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "linear-gradient(to top, rgba(10,10,11,0.34), rgba(10,10,11,0.06) 40%, transparent), radial-gradient(540px circle at 15% 15%, rgba(242,201,76,0.24), transparent 62%)",
          }}
        />

        <div className="pointer-events-none absolute left-4 top-4 max-w-[82%] rounded-2xl border border-[color:var(--border)] bg-[color:var(--bg)]/72 p-3 shadow-[var(--shadow)] backdrop-blur-xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-[color:var(--border)] bg-[color:var(--surface)]/65 px-3 py-1 text-xs font-semibold">
            <MapPin size={14} className="text-[color:var(--gold2)]" />
            <span>{streetLabel}</span>
          </div>
          <div className="mt-2 text-xs text-[color:var(--text)]/85">{areaLabel}</div>
          {isPlaceholder ? (
            <div className="mt-1 text-[11px] text-[color:var(--muted)]">
              Placeholder coordinates until listing lat/lng is available.
            </div>
          ) : null}
        </div>

        <div className="pointer-events-none absolute bottom-4 left-4 right-4 flex flex-wrap items-center justify-between gap-2">
          <div className="rounded-full border border-[color:var(--border)] bg-[color:var(--bg)]/70 px-3 py-1 text-[11px] text-[color:var(--muted)] backdrop-blur-md">
            Drag to explore - Scroll to zoom
          </div>
          <div className="rounded-full border border-[color:var(--border)] bg-[color:var(--bg)]/70 px-3 py-1 text-[11px] font-semibold backdrop-blur-md">
            {formatCoord(latitude)}, {formatCoord(longitude)}
          </div>
        </div>

        {!isReady && !hasError ? (
          <div className="absolute inset-0 grid place-items-center bg-[color:var(--bg)]/35 backdrop-blur-[1.5px]">
            <div className="rx-pill">Loading map view...</div>
          </div>
        ) : null}

        {hasError ? (
          <div className="absolute inset-0 grid place-items-center bg-[color:var(--surface)]/92 p-6 text-center">
            <div className="text-sm font-semibold">Map unavailable</div>
            <div className="rx-muted mt-2 text-xs">
              Could not load map tiles right now. Coordinates: {formatCoord(latitude)}, {formatCoord(longitude)}
            </div>
          </div>
        ) : null}

        <div className="pointer-events-none absolute bottom-1 right-3 text-[10px] text-white/80">
          {OSM_ATTRIBUTION_LABEL}
        </div>
      </div>
    </div>
  );
}

