/**
 * lib/geo.ts
 * ---------------------------------------------------------------------------
 * Shared geographic types and helpers for hyper-local birth-place precision.
 *
 *   - `AdministrativeHierarchy`: Village -> Tehsil (Admin Level 3) -> District
 *     -> State -> Country chain extracted from OpenStreetMap / Photon data.
 *   - `roundCoordinate6`: 6-decimal coordinate precision (~0.11 m at equator).
 *   - Canonical label: "Village, Tehsil, District, State".
 * -------------------------------------------------------------------------
 */

/** Decimal places kept for latitude / longitude. 1e-6 deg ~= 0.11 m. */
export const COORDINATE_PRECISION_DIGITS = 6;

/** Administrative level treated as Tehsil / Block (OSM `admin_level=3`). */
export const ADMIN_LEVEL_TEHSIL_BLOCK = 3;

/**
 * Administrative hierarchy of a place, finest -> coarsest.
 * Empty string when a level is unknown; never `undefined`.
 */
export interface AdministrativeHierarchy {
  /** Village / hamlet / locality / town / city name. */
  village: string;
  /**
   * Administrative Level 3 (Tehsil / Block / Taluk / Taluka / Mandal /
   * Sub-district). Falls back to district when no separate level-3 unit
   * exists; "" when unknown.
   */
  tehsil: string;
  /** Administrative district (Photon `district`, else `county`). */
  district: string;
  /** State / province / region. */
  state: string;
  /** Country. */
  country: string;
  /** ISO 3166-1 alpha-2 country code, upper-case, or "". */
  countryCode: string;
  /** OSM `admin_level` of the feature itself, if known. */
  adminLevel?: number | null;
}

/** An empty hierarchy. */
export const EMPTY_HIERARCHY: AdministrativeHierarchy = {
  village: "",
  tehsil: "",
  district: "",
  state: "",
  country: "",
  countryCode: "",
};

/** Round a coordinate to 6 decimal places (hyper-local precision). */
export function roundCoordinate6(value: number): number {
  if (!Number.isFinite(value)) return value;
  const rounded = Math.round(value * 1e6) / 1e6;
  // Normalize -0.
  return Object.is(rounded, -0) ? 0 : rounded;
}

/** Clamp latitude to [-90, 90]. */
export function clampLatitude(lat: number): number {
  return Math.max(-90, Math.min(90, lat));
}

/** Clamp longitude to [-180, 180]. */
export function clampLongitude(lon: number): number {
  return Math.max(-180, Math.min(180, lon));
}

/** Normalize a coordinate pair: clamp + 6-dp rounding. */
export function normalizeCoordinates(latitude: number, longitude: number): { latitude: number; longitude: number } {
  return {
    latitude: roundCoordinate6(clampLatitude(latitude)),
    longitude: roundCoordinate6(clampLongitude(longitude)),
  };
}

/** Format a coordinate with exactly 6 decimals. */
export function formatCoordinate6(value: number): string {
  return Number.isFinite(value) ? value.toFixed(6) : "—";
}

const MISSING = "—";

/**
 * Canonical display label: "Village, Tehsil, District, State".
 * Missing segments render as "—". Empty hierarchy -> "".
 */
export function formatPlaceLabelFromHierarchy(h: AdministrativeHierarchy): string {
  const parts = [h.village, h.tehsil, h.district, h.state];
  const hasAny = parts.some((p) => p.trim().length > 0);
  if (!hasAny) return "";
  return parts.map((p) => (p.trim().length > 0 ? p.trim() : MISSING)).join(", ");
}

/** Compact label with empty segments omitted. */
export function formatPlaceShortLabelFromHierarchy(h: AdministrativeHierarchy): string {
  return [h.village, h.tehsil, h.district, h.state].filter((s) => s.trim().length > 0).join(", ");
}
