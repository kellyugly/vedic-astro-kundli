/**
 * lib/birth-record.ts
 * ---------------------------------------------------------------------------
 * Canonical birth record with hyper-local precision.
 *
 *   - `placeLabel`: canonical "Village, Tehsil, District, State".
 *   - `administrativeHierarchy`: village -> tehsil -> district -> state ->
 *     country chain (Administrative Level 3 = tehsil/block).
 *   - Coordinates at 6-decimal precision (~0.11 m).
 *   - Auto-calculated timezone + UTC offset from the exact coordinates.
 * -------------------------------------------------------------------------
 */

import type { AdministrativeHierarchy } from "./geo";

/** Hyper-local birthplace details stored in the birth record. */
export interface BirthPlaceRecord {
  /** Canonical display label "Village, Tehsil, District, State". */
  placeLabel: string;
  /** Administrative hierarchy. */
  administrativeHierarchy: AdministrativeHierarchy;
  /** Latitude, degrees north (+), 6-dp. */
  latitude: number;
  /** Longitude, degrees east (+), 6-dp. */
  longitude: number;
  /** IANA timezone name resolved from coordinates, e.g. "Asia/Kolkata". */
  timezone?: string;
  /** UTC offset in minutes at the birth instant (e.g. 330). */
  timezoneOffsetMinutes?: number;
  /** UTC offset string "+05:30". */
  timezoneOffset?: string;
  /** Whether the zone observes daylight saving. */
  hasDaylightSaving?: boolean;
  /** Whether daylight saving is active at the birth instant. */
  isDaylightSavingActive?: boolean;
}

/** A complete birth record. */
export interface BirthRecord extends BirthPlaceRecord {
  /** Name. */
  name?: string;
  /** Local birth date "YYYY-MM-DD" at the birthplace. */
  date: string;
  /** Local birth time "HH:mm" at the birthplace (null = unknown). */
  time?: string | null;
  /** Converted UTC instant ISO-8601 (when timezone resolved). */
  utcIso?: string;
  /** Local time with embedded UTC offset, e.g. "14:30+05:30". */
  localTimeWithOffset?: string;
}

/** Response echo from /api/kundli. */
export interface BirthRecordEcho extends BirthRecord {
  lat?: number;
  lon?: number;
}
