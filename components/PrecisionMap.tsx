"use client";

/**
 * PrecisionMap
 * ---------------------------------------------------------------------------
 * Hyper-local location picker.
 *
 *   <PrecisionMap
 *     latitude={place.latitude}
 *     longitude={place.longitude}
 *     onApply={(coords) => ...}   // 6-dp lat/lon chosen on the map
 *   />
 *
 * Renders a "Pick on Map" button (lucide `MapPin`). Clicking it opens a
 * modal with a Leaflet map centered on the search result; the user drags
 * the pin (or clicks) to their exact house. Coordinates are emitted with
 * 6-decimal precision (~0.11 m). Confirming calls `onApply`; canceling
 * calls `onCancel`; every drag also streams through `onChange`.
 * -------------------------------------------------------------------------
 */

import { useCallback, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { Check, MapPin, X } from "lucide-react";
import { formatCoordinate6, normalizeCoordinates } from "@/lib/geo";
import type { LatLng6 } from "./PrecisionMapCanvas";

// Leaflet requires `window`; render the canvas client-side only.
const PrecisionMapCanvas = dynamic(() => import("./PrecisionMapCanvas").then((m) => m.PrecisionMapCanvas), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center rounded-xl border border-white/10 bg-black/30 text-sm text-zinc-400">
      Loading map…
    </div>
  ),
});

export interface PrecisionMapCoordinates {
  /** Latitude, 6-dp precision. */
  latitude: number;
  /** Longitude, 6-dp precision. */
  longitude: number;
}

export interface PrecisionMapProps {
  /** Center coordinates (from the place search result). */
  latitude: number;
  longitude: number;
  /** Label shown in the modal header (place name). */
  placeLabel?: string;
  /** Button label. Default "Pick on Map". */
  buttonLabel?: string;
  /** Confirm button label. Default "Use this location". */
  confirmLabel?: string;
  /** Fires with 6-dp coordinates on every drag / click. */
  onChange?: (coords: PrecisionMapCoordinates) => void;
  /** Fires with 6-dp coordinates when the user confirms. */
  onApply?: (coords: PrecisionMapCoordinates) => void;
  /** Fires when the user cancels. */
  onCancel?: () => void;
  /** Disable opening. */
  disabled?: boolean;
  /** Extra classes on the root element. */
  className?: string;
  /** Extra classes on the trigger button. */
  buttonClassName?: string;
  /** Zoom when opened. Default 17. */
  zoom?: number;
}

export function PrecisionMap({
  latitude,
  longitude,
  placeLabel,
  buttonLabel = "Pick on Map",
  confirmLabel = "Use this location",
  onChange,
  onApply,
  onCancel,
  disabled = false,
  className,
  buttonClassName,
  zoom = 17,
}: PrecisionMapProps) {
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState<PrecisionMapCoordinates>(() => normalizeCoordinates(latitude, longitude));

  // Re-center draft whenever the underlying result changes (render-adjust).
  const [prevCenter, setPrevCenter] = useState<PrecisionMapCoordinates>({ latitude, longitude });
  if (latitude !== prevCenter.latitude || longitude !== prevCenter.longitude) {
    setPrevCenter({ latitude, longitude });
    setPosition(normalizeCoordinates(latitude, longitude));
  }

  // Escape closes the modal.
  useEffect(() => {
    if (!open) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        close();
      }
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const handleChange = useCallback(
    (coords: LatLng6) => {
      const next = { latitude: coords.latitude, longitude: coords.longitude };
      setPosition(next);
      onChange?.(next);
    },
    [onChange],
  );

  function close() {
    setOpen(false);
    onCancel?.();
  }

  function apply() {
    onApply?.(position);
    setOpen(false);
  }

  const validCenter = Number.isFinite(latitude) && Number.isFinite(longitude);

  return (
    <div className={["inline-flex", className].filter(Boolean).join(" ")}>
      <button
        type="button"
        disabled={disabled || !validCenter}
        onClick={() => setOpen(true)}
        className={[
          "inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-zinc-200 transition",
          "hover:border-cyan-400/40 hover:bg-white/[0.07] hover:text-cyan-200",
          "disabled:cursor-not-allowed disabled:opacity-50",
          buttonClassName,
        ]
          .filter(Boolean)
          .join(" ")}
      >
        <MapPin className="h-3.5 w-3.5" aria-hidden />
        {buttonLabel}
      </button>

      {open ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Pick exact location on map"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) close();
          }}
        >
          <div className="flex h-[min(80vh,640px)] w-[min(92vw,880px)] flex-col overflow-hidden rounded-2xl border border-white/10 bg-zinc-950 shadow-2xl">
            {/* Header */}
            <div className="flex items-center justify-between gap-3 border-b border-white/[0.07] px-4 py-3">
              <div className="flex min-w-0 items-center gap-2">
                <MapPin className="h-4 w-4 shrink-0 text-cyan-300" aria-hidden />
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-zinc-100">
                    Pick your exact location
                  </p>
                  <p className="truncate text-xs text-zinc-500">
                    {placeLabel ?? `${formatCoordinate6(latitude)}, ${formatCoordinate6(longitude)}`} · drag the pin to your house · 6-decimal precision
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={close}
                aria-label="Close map"
                className="rounded-lg p-1.5 text-zinc-400 transition hover:bg-white/10 hover:text-zinc-100"
              >
                <X className="h-4 w-4" aria-hidden />
              </button>
            </div>

            {/* Map */}
            <div className="relative min-h-0 flex-1">
              {open ? (
                <PrecisionMapCanvas
                  latitude={latitude}
                  longitude={longitude}
                  zoom={zoom}
                  value={position}
                  onChange={handleChange}
                />
              ) : null}
            </div>

            {/* Footer */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.07] px-4 py-3">
              <p className="text-[11px] tabular-nums text-zinc-400">
                lat {formatCoordinate6(position.latitude)} · lon {formatCoordinate6(position.longitude)}
                <span className="ml-2 text-zinc-600">6 dp ≈ 0.11 m</span>
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={close}
                  className="rounded-lg border border-white/10 px-3 py-1.5 text-xs font-medium text-zinc-300 transition hover:bg-white/10"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={apply}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-cyan-400 to-violet-500 px-3 py-1.5 text-xs font-semibold text-zinc-950 transition hover:brightness-110"
                >
                  <Check className="h-3.5 w-3.5" aria-hidden />
                  {confirmLabel}
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export default PrecisionMap;
