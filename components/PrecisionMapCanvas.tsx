"use client";

/**
 * PrecisionMapCanvas
 * ---------------------------------------------------------------------------
 * Inner Leaflet canvas for {@link PrecisionMap}. Loaded with
 * `next/dynamic` + `ssr: false` because Leaflet requires a browser `window`.
 *
 * Controlled: `value` (or initial lat/lon) is the pin position; every
 * drag / click / recenter emits `onChange` with 6-decimal coordinates.
 * -------------------------------------------------------------------------
 */

import { useT } from "@/lib/i18n";
import { useCallback, useEffect, useMemo } from "react";
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { Crosshair } from "lucide-react";
import { formatCoordinate6, normalizeCoordinates } from "@/lib/geo";

export interface LatLng6 {
  latitude: number;
  longitude: number;
}

export interface PrecisionMapCanvasProps {
  /** Center coordinates (from the place search result). */
  latitude: number;
  longitude: number;
  /** Initial zoom. Default 17 (house-level). */
  zoom?: number;
  /** Fires with 6-dp coordinates on every drag / click / recenter. */
  onChange?: (coords: LatLng6) => void;
  /** Controlled pin position override. */
  value?: LatLng6 | null;
  /** Tile layer URL. Default OpenStreetMap. */
  tileUrl?: string;
  /** Attribution HTML for the tile layer. */
  attribution?: string;
  className?: string;
}

const DEFAULT_TILE_URL = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
const DEFAULT_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

/* A self-contained pin icon (no external image assets). */
const pinIcon = L.divIcon({
  className: "precision-map-pin",
  html: `<svg xmlns="http://www.w3.org/2000/svg" width="30" height="42" viewBox="0 0 24 24" fill="none" stroke="#0891b2" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="filter: drop-shadow(0 2px 3px rgba(0,0,0,.45));">
    <path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0"/>
    <circle cx="12" cy="10" r="3" fill="#ecfeff"/>
  </svg>`,
  iconSize: [30, 42],
  iconAnchor: [15, 40],
  popupAnchor: [0, -36],
});

function toLatLng6(lat: number, lng: number): LatLng6 {
  const { latitude, longitude } = normalizeCoordinates(lat, lng);
  return { latitude, longitude };
}

/** Keep the map sized correctly after mount / container changes. */
function MapSizer() {
  const map = useMap();
  useEffect(() => {
    const t = setTimeout(() => map.invalidateSize(), 0);
    return () => clearTimeout(t);
  }, [map]);
  return null;
}

/** Click anywhere to move the pin. */
function ClickToMove({ onMove }: { onMove: (coords: LatLng6) => void }) {
  useMapEvents({
    click(e) {
      onMove(toLatLng6(e.latlng.lat, e.latlng.lng));
    },
  });
  return null;
}

/** Recenter button wired to the live map instance. */
function RecenterButton({ center, onRecenter }: { center: LatLng6; onRecenter: () => void }) {
  const { t } = useT();
  const map = useMap();
  return (
    <button
      type="button"
      onClick={() => {
        map.setView([center.latitude, center.longitude], Math.max(map.getZoom(), 15), { animate: true });
        onRecenter();
      }}
      className="absolute right-2 top-2 z-[1000] inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs font-medium text-stone-900 shadow-lg backdrop-blur transition hover:bg-orange-50"
      title={t("Recenter on the search result")}
    >
      <Crosshair className="h-3.5 w-3.5" aria-hidden />
      {t("Recenter")}
    </button>
  );
}

export function PrecisionMapCanvas({
  latitude,
  longitude,
  zoom = 17,
  onChange,
  value,
  tileUrl = DEFAULT_TILE_URL,
  attribution = DEFAULT_ATTRIBUTION,
  className,
}: PrecisionMapCanvasProps) {
  const { t } = useT();
  const origin = useMemo(() => toLatLng6(latitude, longitude), [latitude, longitude]);
  const position: LatLng6 = value ? toLatLng6(value.latitude, value.longitude) : origin;

  const emit = useCallback(
    (coords: LatLng6) => {
      onChange?.(coords);
    },
    [onChange],
  );

  const eventHandlers = useMemo(
    () => ({
      dragend(e: L.DragEndEvent) {
        const marker = e.target as L.Marker;
        const ll = marker.getLatLng();
        emit(toLatLng6(ll.lat, ll.lng));
      },
    }),
    [emit],
  );

  return (
    <div className={["relative h-full w-full", className].filter(Boolean).join(" ")}>
      <MapContainer
        center={[origin.latitude, origin.longitude]}
        zoom={zoom}
        scrollWheelZoom
        className="h-full w-full rounded-xl"
        attributionControl
      >
        <TileLayer url={tileUrl} attribution={attribution} maxZoom={19} />
        <MapSizer />
        <ClickToMove onMove={emit} />
        <RecenterButton center={origin} onRecenter={() => emit(origin)} />
        <Marker
          position={[position.latitude, position.longitude]}
          icon={pinIcon}
          draggable
          autoPan
          eventHandlers={eventHandlers}
        />
      </MapContainer>

      {/* 6-decimal precision readout */}
      <div className="pointer-events-none absolute bottom-2 left-2 z-[1000] rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-[11px] tabular-nums text-stone-900 shadow-lg backdrop-blur">
        <span className="text-stone-600">{t("Latitude")}</span> {formatCoordinate6(position.latitude)}{" "}
        <span className="text-stone-600">{t("Longitude")}</span> {formatCoordinate6(position.longitude)}
      </div>
    </div>
  );
}

export default PrecisionMapCanvas;
