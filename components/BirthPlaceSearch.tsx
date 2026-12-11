"use client";

/**
 * BirthPlaceSearch
 * ---------------------------------------------------------------------------
 * Single "Birth Place" search bar backed by the Photon API (OpenStreetMap).
 *
 * HYPER-LOCAL PRECISION
 *   - Photon results are refined to PRIORITIZE Administrative Level 3
 *     (Tehsil / Block / Taluk / Taluka / Mandal / Sub-district) — see
 *     `adminLevel3Score`. Accepts explicit tehsil/block keys, OSM
 *     `admin_level=3`, and tehsil-named boundaries.
 *   - Labels render as "Village, Tehsil, District, State".
 *   - Administrative hierarchy (village -> tehsil -> district -> state ->
 *     country) is captured into `administrativeHierarchy`.
 *   - Coordinates are rounded to 6 decimals (~0.11 m).
 *   - "Pick on Map" opens a Leaflet `PrecisionMap`; drag the pin to your
 *     exact house.
 *   - Timezone offset is AUTO-CALCULATED from the exact selected
 *     coordinates via GET /api/timezone and stored on the place.
 *
 * Photon endpoint: https://photon.komoot.io/api/?q=...&limit=...&lang=en
 * Photon is CORS-enabled; no API key required. (OSM data, ODbL license.)
 * -------------------------------------------------------------------------
 */

import { useT } from "@/lib/i18n";
import { fetchSteady, friendlyMessage } from "@/lib/friendly";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import { PrecisionMap } from "@/components/PrecisionMap";
import {
  ADMIN_LEVEL_TEHSIL_BLOCK,
  EMPTY_HIERARCHY,
  normalizeCoordinates,
  type AdministrativeHierarchy,
} from "@/lib/geo";

/** A normalized birth-place selection. */
export interface BirthPlace {
  /** Stable id (osm_type + osm_id when available). */
  id: string;
  /** Full display label: "Village, Tehsil, District, State". */
  label: string;
  /** Explicit place label (same as `label`; stored in the birth record). */
  placeLabel: string;
  /** Village / city / town (or other locality) name. */
  cityOrVillage: string;
  /** Administrative Level 3 — Tehsil / Block / Taluk / Taluka / Mandal. */
  tehsil: string;
  /** Administrative district (Photon `district`, else `county`). */
  district: string;
  /** State / province / region. */
  state: string;
  /** Country. */
  country: string;
  /** ISO 3166-1 alpha-2 country code, upper-case, or "". */
  countryCode: string;
  /** Administrative hierarchy (village -> tehsil -> district -> state -> country). */
  administrativeHierarchy: AdministrativeHierarchy;
  /** OSM `admin_level` of the feature itself, if known. */
  adminLevel?: number | null;
  /** Geographic latitude, degrees north (+), 6-decimal precision. */
  latitude: number;
  /** Geographic longitude, degrees east (+), 6-decimal precision. */
  longitude: number;
  /** OSM feature key, e.g. "place". */
  osmKey?: string;
  /** OSM feature value, e.g. "city", "village", "town". */
  osmValue?: string;

  /* --- Hyper-local precision metadata --- */
  /** True when coordinates were refined on the map (exact house pin). */
  preciseCoordinates?: boolean;
  /** IANA timezone name resolved from exact coordinates, e.g. "Asia/Kolkata". */
  timezone?: string;
  /** Auto-calculated UTC offset in minutes (e.g. 330 for +05:30). */
  timezoneOffsetMinutes?: number | null;
  /** Auto-calculated UTC offset string, e.g. "+05:30". */
  timezoneOffset?: string;
  /** UTC offset in hours (e.g. 5.5). */
  timezoneOffsetHours?: number | null;
  /** Whether the zone observes daylight saving. */
  hasDaylightSaving?: boolean;
  /** Whether daylight saving is active. */
  isDaylightSavingActive?: boolean;
  /** Timezone resolution source (e.g. "geo-tz"). */
  timezoneSource?: string;
}

/** Raw Photon `properties`. */
export interface PhotonProperties {
  osm_type?: string;
  osm_id?: number | string;
  osm_key?: string;
  osm_value?: string;
  type?: string;
  name?: string;
  localname?: string;
  label?: string;
  /** Locality name. */
  locality?: string;
  /** City name (set when feature sits inside a city). */
  city?: string;
  town?: string;
  village?: string;
  hamlet?: string;
  suburb?: string;
  district?: string;
  county?: string;
  /** Administrative level-3 tehsil / block names (when present). */
  tehsil?: string;
  block?: string;
  taluk?: string;
  taluka?: string;
  mandal?: string;
  subdistrict?: string;
  state?: string;
  country?: string;
  countrycode?: string;
  postcode?: string;
  /** OSM admin_level (Photon exposes it under `extra`; accept both). */
  admin_level?: number | string;
  adminLevel?: number | string;
  /** Photon `extra` bag (e.g. `{ admin_level: "3" }`). */
  extra?: Record<string, unknown>;
  extent?: number[];
  [key: string]: unknown;
}

/** Raw Photon GeoJSON feature. */
export interface PhotonFeature {
  type?: string;
  properties?: PhotonProperties;
  geometry?: { type?: string; coordinates?: number[] };
}

/** Raw Photon API response. */
export interface PhotonResponse {
  type?: string;
  features?: PhotonFeature[];
}

export interface BirthPlaceSearchProps {
  /** Currently selected place (controlled value, optional). */
  value?: BirthPlace | null;
  /** Fires with the chosen place, or `null` when selection is cleared. */
  onSelect: (place: BirthPlace | null) => void;
  /** Optional change callback for every keystroke in the search field. */
  onQueryChange?: (query: string) => void;
  /** Field label. Default "Birth Place". */
  label?: string;
  /** Input placeholder. */
  placeholder?: string;
  /** Extra classes on the root element. */
  className?: string;
  /** Minimum characters before searching. Default 2. */
  minLength?: number;
  /** Max results. Default 8. */
  limit?: number;
  /** Debounce in ms. Default 300. */
  debounceMs?: number;
  /** Disable the input. */
  disabled?: boolean;
  /** Required field. */
  required?: boolean;
  /** Place search endpoint override (default /api/places, which asks Photon and falls back to Nominatim). */
  endpoint?: string;
  /** Our timezone API endpoint override (default /api/timezone). */
  timezoneEndpoint?: string;
  /** Show the "Pick on Map" precision control. Default true. */
  showPrecisionMap?: boolean;
  /** Auto-calculate timezone offset from coordinates. Default true. */
  autoTimezone?: boolean;
}

const PHOTON_ENDPOINT = "/api/places";
const TIMEZONE_ENDPOINT = "/api/timezone";
const DEFAULT_LIMIT = 8;
const DEFAULT_MIN_LENGTH = 2;
const DEFAULT_DEBOUNCE_MS = 300;
const MISSING = "—";

/* ---------------------------------------------------------------------------
 * Photon -> BirthPlace normalization
 * ------------------------------------------------------------------------- */

function str(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function firstNonEmpty(...values: unknown[]): string {
  for (const v of values) {
    const s = str(v);
    if (s) return s;
  }
  return "";
}

function num(value: unknown): number | null {
  const n = typeof value === "number" ? value : typeof value === "string" && value.trim() !== "" ? Number(value) : NaN;
  return Number.isFinite(n) ? n : null;
}

function extraOf(p: PhotonProperties): Record<string, unknown> {
  return p.extra && typeof p.extra === "object" ? (p.extra as Record<string, unknown>) : {};
}

/** Normalized key form for scanning. */
function normKey(key: string): string {
  return key.toLowerCase().replace(/[\s-]+/g, "_");
}

/* Keys that indicate Administrative Level 3 (Tehsil / Block / Taluk / Mandal). */
const TEHSIL_KEYS = new Set([
  "tehsil",
  "tehsil_name",
  "tehsilname",
  "block",
  "block_name",
  "blockname",
  "taluk",
  "taluka",
  "taluk_name",
  "taluka_name",
  "mandal",
  "mandalam",
  "mandal_name",
  "subdistrict",
  "sub_district",
  "sub_district_name",
  "subdistrict_name",
  "tahsil",
  "tahsil_name",
]);

/* Tehsil-ish name keywords (e.g. "Kanker Tahsil", "X Taluk", "Y Block"). */
const TEHSIL_NAME_RE = /\b(tehsil|tahsil|taluk|taluka|block|mandal|mandalam)\b/i;

/** Scan a properties bag for any explicit tehsil/block key. */
function scanForTehsil(obj: Record<string, unknown> | undefined): string {
  if (!obj) return "";
  for (const [key, value] of Object.entries(obj)) {
    if (TEHSIL_KEYS.has(normKey(key))) {
      const s = str(value);
      if (s) return s;
    }
  }
  return "";
}

/** OSM `admin_level`, wherever Photon puts it. */
export function adminLevelOf(p: PhotonProperties): number | null {
  const extra = extraOf(p);
  return (
    num(p.admin_level) ??
    num(p.adminLevel) ??
    num(extra.admin_level) ??
    num(extra.adminLevel) ??
    null
  );
}

/** Village / town / city / locality segment. Village preferred, then name. */
function cityOrVillageOf(p: PhotonProperties): string {
  const name = str(p.name);
  const isBoundary = str(p.osm_key) === "boundary";
  const extra = extraOf(p);
  return firstNonEmpty(
    p.village,
    isBoundary ? "" : name,
    p.city,
    p.town,
    p.hamlet,
    p.locality,
    p.suburb,
    str(extra.village),
    p.label,
  );
}

/**
 * Administrative Level 3 (Tehsil / Block) segment.
 *
 * Priority:
 *   1. Explicit tehsil/block/taluk/taluka/mandal/sub-district keys (p + extra).
 *   2. OSM `admin_level=3` feature name.
 *   3. Tehsil-named boundary/place (e.g. "Kanker Tahsil", "X Taluk", "Y Block").
 */
export function tehsilOf(p: PhotonProperties): string {
  const explicit = firstNonEmpty(scanForTehsil(p), scanForTehsil(extraOf(p)));
  if (explicit) return explicit;
  const name = str(p.name);
  if (adminLevelOf(p) === ADMIN_LEVEL_TEHSIL_BLOCK && name) return name;
  if (name && TEHSIL_NAME_RE.test(name)) return name;
  return "";
}

/** District segment: Photon `district`, falling back to `county`. */
export function districtOf(p: PhotonProperties): string {
  const extra = extraOf(p);
  return firstNonEmpty(p.district, str(extra.district), p.county, str(extra.county));
}

/** Build administrative hierarchy from Photon properties. */
export function administrativeHierarchyOf(p: PhotonProperties): AdministrativeHierarchy {
  const village = cityOrVillageOf(p);
  const tehsil = tehsilOf(p);
  const district = districtOf(p);
  return {
    village,
    tehsil,
    district,
    state: str(p.state),
    country: str(p.country),
    countryCode: str(p.countrycode).toUpperCase(),
    adminLevel: adminLevelOf(p),
  };
}

/**
 * Canonical place parts, always length 4:
 * [Village, Tehsil, District, State]; missing segments become "—".
 */
export function placeParts(p: PhotonProperties): [string, string, string, string] {
  const h = administrativeHierarchyOf(p);
  return [
    h.village || MISSING,
    h.tehsil || MISSING,
    h.district || MISSING,
    h.state || MISSING,
  ];
}

/** Build canonical "Village, Tehsil, District, State". Empty -> "". */
export function formatPlaceLabel(p: PhotonProperties): string {
  const h = administrativeHierarchyOf(p);
  const hasAny = Boolean(h.village || h.tehsil || h.district || h.state);
  return hasAny ? placeParts(p).join(", ") : "";
}

/** Compact label with empty segments omitted (for secondary display). */
export function formatPlaceShortLabel(p: PhotonProperties): string {
  const h = administrativeHierarchyOf(p);
  return [h.village, h.tehsil, h.district, h.state].filter((s) => s.length > 0).join(", ");
}

/**
 * Ranking score prioritizing Administrative Level 3 (Tehsil / Block).
 * Higher sorts first.
 */
export function adminLevel3Score(p: BirthPlace): number {
  let score = 0;
  if (p.administrativeHierarchy.adminLevel === ADMIN_LEVEL_TEHSIL_BLOCK || p.adminLevel === ADMIN_LEVEL_TEHSIL_BLOCK) {
    score += 100;
  }
  if (p.administrativeHierarchy.tehsil || p.tehsil) score += 30;
  if (p.osmKey === "boundary" && p.osmValue === "administrative") score += 10;
  const name = p.administrativeHierarchy.village || p.label;
  if (TEHSIL_NAME_RE.test(name)) score += 15;
  // Prefer place features over street/POI noise.
  const value = (p.osmValue ?? "").toLowerCase();
  if (["village", "hamlet", "town", "city", "suburb", "locality", "administrative", "county", "district", "municipality"].includes(value)) {
    score += 5;
  }
  return score;
}

/** Normalize a Photon feature into a {@link BirthPlace}. */
export function extractBirthPlace(feature: PhotonFeature): BirthPlace | null {
  const p = feature.properties ?? {};
  const coords = feature.geometry?.coordinates;
  if (!Array.isArray(coords) || coords.length < 2) return null;
  const lon = Number(coords[0]);
  const lat = Number(coords[1]);
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
  if (lat < -90 || lat > 90 || lon < -180 || lon > 180) return null;

  // Hyper-local precision: 6 decimals (~0.11 m).
  const { latitude, longitude } = normalizeCoordinates(lat, lon);

  const osmType = str(p.osm_type);
  const osmId = p.osm_id !== undefined ? String(p.osm_id) : "";
  const id = osmType && osmId ? `${osmType}${osmId}` : `${latitude.toFixed(6)},${longitude.toFixed(6)}`;

  const administrativeHierarchy = administrativeHierarchyOf(p);
  const label =
    formatPlaceShortLabel(p) || `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`;

  return {
    id,
    label,
    placeLabel: label,
    cityOrVillage: administrativeHierarchy.village,
    tehsil: administrativeHierarchy.tehsil,
    district: administrativeHierarchy.district,
    state: administrativeHierarchy.state,
    country: administrativeHierarchy.country,
    countryCode: administrativeHierarchy.countryCode,
    administrativeHierarchy: { ...EMPTY_HIERARCHY, ...administrativeHierarchy },
    adminLevel: administrativeHierarchy.adminLevel ?? null,
    latitude,
    longitude,
    osmKey: str(p.osm_key) || undefined,
    osmValue: str(p.osm_value) || undefined,
  };
}

/** Query Photon and return normalized places, prioritizing Administrative Level 3. */
export async function searchPhotonPlaces(
  query: string,
  options: { limit?: number; endpoint?: string; signal?: AbortSignal; osmTag?: string } = {},
): Promise<BirthPlace[]> {
  const q = query.trim();
  if (!q) return [];
  const endpoint = options.endpoint ?? PHOTON_ENDPOINT;
  const params = new URLSearchParams({
    q,
    limit: String(options.limit ?? DEFAULT_LIMIT),
    lang: "en",
  });
  if (options.osmTag) params.set("osm_tag", options.osmTag);

  const fetchFeatures = async (p: URLSearchParams): Promise<PhotonFeature[]> => {
    const response = await fetchSteady(`${endpoint}?${p.toString()}`, {
      signal: options.signal,
      headers: { Accept: "application/json" },
    });
    if (!response.ok) throw new Error("Place search is busy right now. Try again in a moment, or use Pick on Map.");
    const data = (await response.json()) as PhotonResponse;
    return Array.isArray(data.features) ? data.features : [];
  };

  // Primary results + (when not caller-filtered) a supplemental
  // administrative-boundary query to surface Administrative Level 3
  // (Tehsil / Block) results, which Photon ranks low.
  const queries: Promise<PhotonFeature[]>[] = [fetchFeatures(params)];
  if (!options.osmTag) {
    const adminParams = new URLSearchParams(params);
    adminParams.set("osm_tag", "boundary:administrative");
    queries.push(fetchFeatures(adminParams).catch(() => []));
  }
  const featureLists = await Promise.all(queries);

  // Merge + dedupe by OSM identity (fall back to coordinates).
  const seen = new Set<string>();
  const features: PhotonFeature[] = [];
  for (const list of featureLists) {
    for (const feature of list) {
      const key = featureKey(feature);
      if (seen.has(key)) continue;
      seen.add(key);
      features.push(feature);
    }
  }

  const places = features
    .map(extractBirthPlace)
    .filter((p): p is BirthPlace => p !== null);

  // Places whose name matches what was typed come first, then the search engine's own order.
  const typed = q.split(",")[0].trim().toLowerCase();
  const rank = (place: BirthPlace) => {
    const name = place.cityOrVillage.toLowerCase();
    if (name === typed) return 0;
    if (name.startsWith(typed)) return 1;
    return place.label.toLowerCase().includes(typed) ? 2 : 3;
  };
  const limit = options.limit ?? DEFAULT_LIMIT;
  return places
    .map((place, index) => ({ place, index }))
    .sort((a, b) => rank(a.place) - rank(b.place) || a.index - b.index)
    .map(({ place }) => place)
    .slice(0, limit);
}

/** Stable dedupe key for a Photon feature. */
function featureKey(feature: PhotonFeature): string {
  const p = feature.properties ?? {};
  const osmType = str(p.osm_type);
  const osmId = p.osm_id !== undefined ? String(p.osm_id) : "";
  if (osmType && osmId) return `${osmType}${osmId}`;
  const coords = feature.geometry?.coordinates ?? [];
  return `${str(p.name)}@${coords[0] ?? ""},${coords[1] ?? ""}`;
}

/* ---------------------------------------------------------------------------
 * Timezone auto-calculation from exact coordinates
 * ------------------------------------------------------------------------- */

interface TimezoneApiResponse {
  ok?: boolean;
  timeZone?: string;
  utcOffsetMinutes?: number;
  utcOffsetString?: string;
  utcOffsetHours?: number;
  hasDaylightSaving?: boolean;
  isDaylightSavingActive?: boolean;
  source?: string;
}

async function fetchTimezoneForCoordinates(
  latitude: number,
  longitude: number,
  endpoint: string,
  signal?: AbortSignal,
): Promise<Partial<BirthPlace>> {
  const response = await fetchSteady(
    `${endpoint}?lat=${encodeURIComponent(String(latitude))}&lon=${encodeURIComponent(String(longitude))}`,
    { signal, headers: { Accept: "application/json" } },
  );
  if (!response.ok) throw new Error(`Timezone lookup failed (${response.status}).`);
  const tz = (await response.json()) as TimezoneApiResponse;
  return {
    timezone: tz.timeZone ?? "",
    timezoneOffsetMinutes: typeof tz.utcOffsetMinutes === "number" ? tz.utcOffsetMinutes : null,
    timezoneOffset: tz.utcOffsetString ?? "",
    timezoneOffsetHours: typeof tz.utcOffsetHours === "number" ? tz.utcOffsetHours : null,
    hasDaylightSaving: Boolean(tz.hasDaylightSaving),
    isDaylightSavingActive: Boolean(tz.isDaylightSavingActive),
    timezoneSource: tz.source ?? "",
  };
}

/* ---------------------------------------------------------------------------
 * Component
 * ------------------------------------------------------------------------- */

export function BirthPlaceSearch({
  value,
  onSelect,
  onQueryChange,
  label = "Birth Place",
  placeholder = "Search village, tehsil, town or city… e.g. Varanasi",
  className,
  minLength = DEFAULT_MIN_LENGTH,
  limit = DEFAULT_LIMIT,
  debounceMs = DEFAULT_DEBOUNCE_MS,
  disabled = false,
  required = false,
  endpoint = PHOTON_ENDPOINT,
  timezoneEndpoint = TIMEZONE_ENDPOINT,
  showPrecisionMap = true,
  autoTimezone = true,
}: BirthPlaceSearchProps) {
  const { t } = useT();
  const [query, setQuery] = useState<string>(value?.label ?? "");
  const [results, setResults] = useState<BirthPlace[]>([]);
  const [open, setOpen] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [activeIndex, setActiveIndex] = useState<number>(-1);
  const [internalSelected, setInternalSelected] = useState<BirthPlace | null>(value ?? null);

  const rootRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const listboxId = useId();
  const statusId = useId();

  // Monotonic id to ignore stale async results.
  const requestIdRef = useRef(0);
  // Monotonic id to ignore stale timezone lookups.
  const selectionSeqRef = useRef(0);

  // Controlled when `value` is provided; otherwise self-managed.
  const isControlled = value !== undefined;
  const selected: BirthPlace | null = isControlled ? (value ?? null) : internalSelected;

  const trimmedQuery = query.trim();
  const hasActiveQuery = trimmedQuery.length >= minLength && !(selected && trimmedQuery === selected.label);
  const isSearching = loading && hasActiveQuery;

  // Adjust query text when a controlled `value` changes (React render-adjust pattern).
  const [prevValue, setPrevValue] = useState<BirthPlace | null | undefined>(value);
  if (value !== prevValue) {
    setPrevValue(value);
    if (value) setQuery(value.label);
    // The form was cleared from outside: empty the box too (but keep what is being typed).
    else if (prevValue && query === prevValue.label) setQuery("");
  }

  // Close on outside click.
  useEffect(() => {
    function onPointerDown(event: MouseEvent) {
      if (!rootRef.current) return;
      if (!rootRef.current.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, []);

  // Debounced Photon search. All setState calls happen inside async callbacks
  // (timer / promise), never synchronously in the effect body.
  useEffect(() => {
    const q = query.trim();
    const requestId = ++requestIdRef.current;

    // Nothing to search; invalidate any in-flight request. State resets
    // happen in event handlers, not here.
    if (q.length < minLength || (selected && q === selected.label)) {
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => {
      setLoading(true);
      setError(null);
      searchPhotonPlaces(q, { limit, endpoint, signal: controller.signal })
        .then((places) => {
          // Fall back to `place`-only search when unfiltered yields nothing.
          if (places.length === 0) {
            return searchPhotonPlaces(q, { limit, endpoint, signal: controller.signal, osmTag: "place" });
          }
          return places;
        })
        .then((places) => {
          if (requestId !== requestIdRef.current) return;
          setResults(places);
          setActiveIndex(places.length > 0 ? 0 : -1);
          setOpen(true);
        })
        .catch((err: unknown) => {
          if (err instanceof DOMException && err.name === "AbortError") return;
          if (err instanceof Error && err.name === "AbortError") return;
          if (requestId !== requestIdRef.current) return;
          setResults([]);
          setError(friendlyMessage(err, "Place search is busy right now. Try again in a moment, or use Pick on Map."));
          setOpen(true);
        })
        .finally(() => {
          if (requestId === requestIdRef.current) setLoading(false);
        });
    }, debounceMs);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, minLength, limit, debounceMs, endpoint, selected]);

  /**
   * Commit a selection (search result or map-refined place), then
   * AUTO-CALCULATE the timezone offset from the exact 6-dp coordinates.
   */
  const commitSelection = useCallback(
    async (place: BirthPlace, opts?: { precise?: boolean }) => {
      const seq = ++selectionSeqRef.current;
      const { latitude, longitude } = normalizeCoordinates(place.latitude, place.longitude);
      const placeLabel = place.placeLabel ?? place.label;

      const base: BirthPlace = {
        ...place,
        latitude,
        longitude,
        placeLabel,
        preciseCoordinates: opts?.precise ?? place.preciseCoordinates ?? false,
      };

      setInternalSelected(base);
      setQuery(base.label);
      setResults([]);
      setOpen(false);
      setActiveIndex(-1);
      setError(null);
      onSelect(base);

      if (!autoTimezone) return;

      // Auto-calculate timezone offset from the exact selected coordinates.
      try {
        const controller = new AbortController();
        const tz = await fetchTimezoneForCoordinates(latitude, longitude, timezoneEndpoint, controller.signal);
        if (seq !== selectionSeqRef.current) return; // stale; a newer pick won
        const merged: BirthPlace = { ...base, ...tz };
        setInternalSelected(merged);
        onSelect(merged);
      } catch {
        // Keep the base selection; timezone fields stay unset.
      }
    },
    [onSelect, autoTimezone, timezoneEndpoint],
  );

  /** "Pick on Map" applied: exact house pin at 6-dp. */
  const applyMapCoordinates = useCallback(
    (coords: { latitude: number; longitude: number }) => {
      if (!selected) return;
      void commitSelection(
        { ...selected, latitude: coords.latitude, longitude: coords.longitude },
        { precise: true },
      );
    },
    [selected, commitSelection],
  );

  function handleInputChange(text: string) {
    setQuery(text);
    onQueryChange?.(text);
    // Editing after a selection invalidates it until a new pick is made.
    setResults([]);
    if (selected && text !== selected.label) {
      selectionSeqRef.current += 1; // invalidate in-flight timezone lookups
      setInternalSelected(null);
      onSelect(null);
    }
    setOpen(true);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (!open || results.length === 0) {
      if (event.key === "Escape") setOpen(false);
      return;
    }
    switch (event.key) {
      case "ArrowDown":
        event.preventDefault();
        setActiveIndex((i) => (i + 1) % results.length);
        break;
      case "ArrowUp":
        event.preventDefault();
        setActiveIndex((i) => (i - 1 + results.length) % results.length);
        break;
      case "Enter":
        if (activeIndex >= 0 && activeIndex < results.length) {
          event.preventDefault();
          void commitSelection(results[activeIndex]);
        }
        break;
      case "Escape":
        event.preventDefault();
        setOpen(false);
        break;
    }
  }

  return (
    // NOTE: root is `relative`, never `overflow-hidden`, no `transform`/
    // `filter`, so the absolutely-positioned dropdown is never clipped.
    <div ref={rootRef} className={["relative flex w-full flex-col gap-1.5", className].filter(Boolean).join(" ")}>
      <label htmlFor={`${listboxId}-input`} className="text-sm font-medium text-stone-700">
        {label}
        {required ? <span aria-hidden className="ml-1 text-orange-700">*</span> : null}
      </label>

      <div className="relative">
        <span
          aria-hidden
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-stone-500"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="11" cy="11" r="7" />
            <path d="m21 21-4.3-4.3" />
          </svg>
        </span>

        <input
          ref={inputRef}
          id={`${listboxId}-input`}
          type="text"
          role="combobox"
          aria-expanded={open}
          aria-controls={listboxId}
          aria-autocomplete="list"
          aria-activedescendant={activeIndex >= 0 ? `${listboxId}-opt-${activeIndex}` : undefined}
          aria-describedby={statusId}
          autoComplete="off"
          spellCheck={false}
          disabled={disabled}
          required={required}
          value={query}
          placeholder={placeholder}
          onChange={(e) => handleInputChange(e.target.value)}
          onFocus={() => setOpen(true)}
          onKeyDown={handleKeyDown}
          className={[
            "w-full rounded-xl border bg-white py-2.5 pl-9 pr-9 text-stone-900 outline-none transition",
            "placeholder:text-stone-500",
            selected
              ? "border-orange-400 ring-1 ring-orange-400"
              : "border-stone-200 hover:border-orange-300",
            "focus:border-orange-500 focus:ring-2 focus:ring-orange-500/25",
            "disabled:cursor-not-allowed disabled:opacity-50",
          ].join(" ")}
        />

        {isSearching ? (
          <span className="absolute right-3 top-1/2 -translate-y-1/2">
            <span className="block h-4 w-4 animate-spin rounded-full border-2 border-orange-400 border-t-orange-400" aria-hidden />
            <span className="sr-only">{t("Searching…")}</span>
          </span>
        ) : query ? (
          <button
            type="button"
            aria-label={t("Clear birth place")}
            onClick={() => {
              selectionSeqRef.current += 1;
              setQuery("");
              setResults([]);
              setInternalSelected(null);
              onSelect(null);
              inputRef.current?.focus();
            }}
            className="absolute right-0 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-md text-stone-500 transition hover:bg-orange-50 hover:text-orange-700"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden>
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        ) : null}

        {/* Results dropdown
            FORCED: position: absolute; z-index: 9999; anchored under the input;
            never clipped, never hidden behind buttons. */}
        {open && (hasActiveQuery || error) ? (
          <div
            className="birth-place-dropdown absolute left-0 right-0 top-full z-[9999] mt-1.5 overflow-hidden rounded-xl border border-stone-200 bg-white shadow-2xl"
            style={{ position: "absolute", zIndex: 9999 }}
          >
            {error ? (
              <p role="alert" className="px-4 py-3 text-sm text-red-700">{t(error)}</p>
            ) : isSearching && results.length === 0 ? (
              <p className="px-4 py-3 text-sm text-stone-600">{t("Searching…")}</p>
            ) : results.length === 0 ? (
              query.trim().length >= minLength && !(selected && query === selected.label) ? (
                <p className="px-4 py-3 text-sm text-stone-600">{t("No places found for “{q}”.", { q: query.trim() })}</p>
              ) : null
            ) : (
              <ul id={listboxId} role="listbox" aria-label={label} className="max-h-72 overflow-y-auto py-1" style={{ zIndex: 9999, position: "relative" }}>
                {results.map((place, index) => (
                  <li
                    key={place.id}
                    id={`${listboxId}-opt-${index}`}
                    role="option"
                    aria-selected={index === activeIndex}
                    onMouseDown={(e) => {
                      // Prevent input blur before click registers.
                      e.preventDefault();
                      void commitSelection(place);
                    }}
                    onMouseEnter={() => setActiveIndex(index)}
                    className={[
                      "cursor-pointer px-4 py-2.5 text-sm transition",
                      index === activeIndex ? "bg-orange-100" : "bg-transparent",
                    ].join(" ")}
                  >
                    {/* Village, Tehsil, District, State */}
                    <span className="block font-medium text-stone-900">
                      {place.label}
                      {place.osmValue ? (
                        <span className="ml-2 rounded bg-white px-1.5 py-0.5 text-[10px] uppercase tracking-wide text-stone-600">
                          {t(place.osmValue)}
                        </span>
                      ) : null}
                      {place.administrativeHierarchy.adminLevel === ADMIN_LEVEL_TEHSIL_BLOCK ? (
                        <span className="ml-2 rounded bg-orange-100 px-1.5 py-0.5 text-[10px] uppercase tracking-wide text-orange-700">
                          {t("Admin L3 · Tehsil/Block")}
                        </span>
                      ) : null}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ) : null}
      </div>

      {/* Selected place summary (lat/lon captured silently for the API) */}
      {selected ? (
        <div className="flex flex-col gap-1.5">
          <p className="text-xs text-stone-600">
            <span className="font-medium text-orange-700">{selected.placeLabel ?? selected.label}</span>
            {selected.tehsil ? (
              <span className="ml-2 rounded bg-orange-100 px-1.5 py-0.5 text-[10px] uppercase tracking-wide text-orange-700">
                {t("Tehsil · {x}", { x: selected.tehsil })}
              </span>
            ) : null}
          </p>
          {/* Hyper-local precision + auto timezone */}
          <p className="text-[11px] tabular-nums text-stone-500">
            {t("Latitude")} {selected.latitude.toFixed(6)} · {t("Longitude")} {selected.longitude.toFixed(6)}
            {selected.preciseCoordinates ? <span className="ml-2 text-orange-700">· {t("exact house pin")}</span> : null}
            {selected.timezone ? <span className="ml-2">· {selected.timezone}</span> : null}
            {typeof selected.timezoneOffsetMinutes === "number" ? (
              <span className="ml-2">· UTC{selected.timezoneOffset ?? ""}</span>
            ) : null}
          </p>
          {showPrecisionMap ? (
            <div className="mt-0.5">
              <PrecisionMap
                latitude={selected.latitude}
                longitude={selected.longitude}
                placeLabel={selected.placeLabel ?? selected.label}
                disabled={disabled}
                onApply={applyMapCoordinates}
              />
            </div>
          ) : null}
        </div>
      ) : (
        <p className="text-xs text-stone-500">
          {t("Type a few letters, then pick your place from the list.")}
        </p>
      )}

      <span id={statusId} role="status" aria-live="polite" className="sr-only">
        {isSearching ? t("Searching places") : results.length > 0 ? t("{n} places found", { n: results.length }) : ""}
      </span>
    </div>
  );
}

export default BirthPlaceSearch;
