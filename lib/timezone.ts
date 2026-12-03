/**
 * lib/timezone.ts
 * ---------------------------------------------------------------------------
 * Auto-calculate timezone information from exact geographic coordinates.
 *
 *   1. Resolve the OFFICIAL POLITICAL IANA timezone name (e.g. "Asia/Kolkata")
 *      for a lat/lon OFFLINE via `geo-tz` (timezone-boundary-builder data;
 *      no network, no API key). Timezones are NEVER estimated from longitude.
 *   2. Compute the UTC offset in minutes for a specific reference instant
 *      using `Intl.DateTimeFormat` + tzdata (Node 18+, no extra dependency;
 *      handles historical and daylight-saving transitions).
 *
 * Local (birthplace) date + time is converted to a UTC instant with a
 * two-pass offset resolution for accuracy across DST boundaries.
 *
 * India uses a single official zone, "Asia/Kolkata" (UTC+05:30, no DST):
 * any Kanda / India coordinate resolves to UTC offset +05:30 (330 minutes).
 * -------------------------------------------------------------------------
 */

import { find as findTimeZones } from "geo-tz";

/* ---------------------------------------------------------------------------
 * Types
 * ------------------------------------------------------------------------- */

/** Where the resolved timezone / offset came from. */
export type TimezoneSource = "geo-tz" | "intl";

/** Fallback zone when geo-tz cannot resolve a coordinate. */
export const DEFAULT_TIME_ZONE = "UTC";

/** Full timezone resolution for a location + reference instant. */
export interface TimezoneResolution {
  /** Official political IANA timezone name, e.g. "Asia/Kolkata". */
  timeZone: string;
  /** UTC offset in minutes at the reference instant (e.g. 330 for +05:30). */
  utcOffsetMinutes: number;
  /** UTC offset in hours (e.g. 5.5). */
  utcOffsetHours: number;
  /** UTC offset string "+HH:MM" / "-HH:MM". */
  utcOffsetString: string;
  /** Standard (non-DST) UTC offset in minutes, or null. */
  standardUtcOffsetMinutes: number | null;
  /** Whether the zone observes daylight saving. */
  hasDaylightSaving: boolean;
  /** Whether daylight saving is active at the reference instant. */
  isDaylightSavingActive: boolean;
  /** Resolution source. */
  source: TimezoneSource;
  /** Reference instant (UTC ISO-8601) the offset was computed for. */
  referenceTimeUtc: string;
  /** Input local date ("YYYY-MM-DD") when a local time was converted. */
  localDate: string | null;
  /** Input local time ("HH:mm[:ss]") when a local time was converted. */
  localTime: string | null;
  /** Converted UTC date "YYYY-MM-DD" (when local time provided). */
  utcDate: string | null;
  /** Converted UTC time "HH:mm:ss" (when local time provided). */
  utcTime: string | null;
  /** Converted UTC instant ISO-8601 (when local time provided). */
  utcIso: string | null;
  /** Local time with embedded offset, e.g. "14:30+05:30" (when time provided). */
  localTimeWithOffset: string | null;
  /** Unix ms of the resolved instant. */
  utcMs: number;
}

/* ---------------------------------------------------------------------------
 * Offset math
 * ------------------------------------------------------------------------- */

/** Format minutes offset as "+HH:MM" / "-HH:MM". */
export function utcOffsetStringFromMinutes(offsetMinutes: number): string {
  const sign = offsetMinutes < 0 ? "-" : "+";
  const abs = Math.abs(Math.round(offsetMinutes));
  const hh = Math.floor(abs / 60);
  const mm = abs % 60;
  return `${sign}${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;
}

/** True when `name` is a valid IANA timezone known to `Intl`. */
export function isValidTimeZone(name: string): boolean {
  if (!name) return false;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: name });
    return true;
  } catch {
    return false;
  }
}

const dtfCache = new Map<string, Intl.DateTimeFormat>();

function dtfFor(timeZone: string): Intl.DateTimeFormat {
  let dtf = dtfCache.get(timeZone);
  if (!dtf) {
    dtf = new Intl.DateTimeFormat("en-US", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23",
    });
    dtfCache.set(timeZone, dtf);
  }
  return dtf;
}

/**
 * UTC offset in minutes for an IANA timezone at `date`.
 * Positive east of Greenwich (e.g. Asia/Kolkata -> 330).
 */
export function getUtcOffsetMinutesForTimeZone(timeZone: string, date: Date): number {
  const dtf = dtfFor(timeZone);
  const parts = dtf.formatToParts(date);
  const pick = (type: string): number => {
    const found = parts.find((p) => p.type === type);
    return found ? Number(found.value) : NaN;
  };
  const asUtc = Date.UTC(
    pick("year"),
    pick("month") - 1,
    pick("day"),
    pick("hour") % 24,
    pick("minute"),
    pick("second"),
  );
  const epochSeconds = Math.floor(date.getTime() / 1000) * 1000;
  return Math.round((asUtc - epochSeconds) / 60000);
}

/* ---------------------------------------------------------------------------
 * Official political timezone lookup (geo-tz, offline)
 * ------------------------------------------------------------------------- */

/** Clamp latitude to [-90, 90]. */
function clampLatitude(lat: number): number {
  return Math.max(-90, Math.min(90, lat));
}

/** Clamp longitude to [-180, 180]. */
function clampLongitude(lon: number): number {
  return Math.max(-180, Math.min(180, lon));
}

/**
 * Resolve the OFFICIAL POLITICAL IANA timezone name for exact coordinates
 * using `geo-tz` (offline timezone-boundary data). Returns `DEFAULT_TIME_ZONE`
 * ("UTC") when no zone can be resolved. Never estimates from longitude.
 */
export function lookupTimeZoneName(latitude: number, longitude: number): string {
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return DEFAULT_TIME_ZONE;
  try {
    const names = findTimeZones(clampLatitude(latitude), clampLongitude(longitude));
    // Prefer a real named zone over synthetic "Etc/*" entries when both exist.
    const named = names.find((n) => n && !n.startsWith("Etc/") && isValidTimeZone(n));
    if (named) return named;
    const first = names.find((n) => n && isValidTimeZone(n));
    if (first) return first;
  } catch {
    /* fall through to UTC */
  }
  return DEFAULT_TIME_ZONE;
}

/* ---------------------------------------------------------------------------
 * Daylight-saving detection
 * ------------------------------------------------------------------------- */

export interface TimeZoneDstInfo {
  /** Standard (non-DST) UTC offset in minutes, or null. */
  standardUtcOffsetMinutes: number | null;
  /** Whether the zone observes daylight saving. */
  hasDaylightSaving: boolean;
}

/** Collect UTC offsets sampled ~monthly across referenceYear ±1. */
function sampledOffsetsAcrossYear(timeZone: string, referenceMs: number): number[] {
  const year = new Date(referenceMs).getUTCFullYear();
  const offsets = new Set<number>();
  for (let y = year - 1; y <= year + 1; y++) {
    for (let month = 0; month < 12; month++) {
      offsets.add(getUtcOffsetMinutesForTimeZone(timeZone, new Date(Date.UTC(y, month, 15, 12, 0, 0))));
    }
  }
  return [...offsets];
}

/**
 * Determine standard offset + DST behavior for a zone around `referenceMs`.
 * Standard offset = minimum observed offset (DST normally adds time).
 */
export function getTimeZoneDstInfo(timeZone: string, referenceMs: number): TimeZoneDstInfo {
  const samples = sampledOffsetsAcrossYear(timeZone, referenceMs);
  if (samples.length === 0) return { standardUtcOffsetMinutes: null, hasDaylightSaving: false };
  return {
    standardUtcOffsetMinutes: Math.min(...samples),
    hasDaylightSaving: samples.length > 1,
  };
}

/* ---------------------------------------------------------------------------
 * Local (civil) time parsing
 * ------------------------------------------------------------------------- */

const DATE_ONLY_RE = /^(\d{4})-(\d{1,2})-(\d{1,2})/;
const TIME_ONLY_RE = /^(\d{1,2}):(\d{2})(?::(\d{2}))?/;

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

/** Parse local "YYYY-MM-DD" + optional "HH:mm[:ss]" as ms-as-if-UTC. */
export function parseLocalAsUtcMs(localDate: string, localTime?: string | null): number | null {
  const d = localDate.trim().match(DATE_ONLY_RE);
  if (!d) return null;
  let hour = 0;
  let minute = 0;
  let second = 0;
  if (localTime) {
    // Strip any embedded UTC offset tail; local civil time only.
    const cleaned = localTime.trim().replace(/^[T\s]+/, "").replace(/(Z|[+-]\d{2}(?::?\d{2})?)\s*$/i, "").trim();
    const t = cleaned.match(TIME_ONLY_RE);
    if (t) {
      hour = Number(t[1]) % 24;
      minute = Number(t[2]);
      second = t[3] ? Number(t[3]) : 0;
    }
  }
  const ms = Date.UTC(Number(d[1]), Number(d[2]) - 1, Number(d[3]), hour, minute, second);
  return Number.isFinite(ms) ? ms : null;
}

/**
 * True when a time / datetime string already carries a UTC offset or "Z".
 * A bare date tail ("1990-05-15" -> "-15") is NOT mistaken for an offset.
 */
export function hasEmbeddedUtcOffset(time: string): boolean {
  const s = time.trim();
  if (/Z$/i.test(s)) return true;
  const m = s.match(/([+-])(\d{2})(:?(\d{2}))?\s*$/);
  if (!m) return false;
  const before = s.slice(0, s.length - m[0].length).trimEnd();
  // Offset must follow a time-of-day (HH:mm...), not a date-only string.
  return /\d{1,2}:\d{2}(:\d{2})?(\.\d+)?$/.test(before) || m[3] !== undefined;
}

/** Append "+HH:MM"/"-HH:MM" to a local time string. */
export function appendOffsetToTime(time: string, offsetMinutes: number): string {
  return `${time.trim()}${utcOffsetStringFromMinutes(offsetMinutes)}`;
}

/* ---------------------------------------------------------------------------
 * Main API
 * ------------------------------------------------------------------------- */

export interface ResolveTimezoneOptions {
  /** Reference local date "YYYY-MM-DD". When set, local->UTC conversion runs. */
  localDate?: string | null;
  /** Reference local time "HH:mm[:ss]" at the birthplace. */
  localTime?: string | null;
}

/**
 * Auto-calculate timezone offset from exact coordinates.
 *
 * Timezone NAME comes from `geo-tz` (official political IANA zone, offline);
 * the UTC OFFSET comes from `Intl` tzdata at the reference instant
 * (historical + DST aware). No longitude-based estimation.
 *
 * @param latitude   Geographic latitude, degrees north (+).
 * @param longitude  Geographic longitude, degrees east (+).
 * @param options    Optional reference local date/time.
 */
export async function resolveTimezoneOffset(
  latitude: number,
  longitude: number,
  options: ResolveTimezoneOptions = {},
): Promise<TimezoneResolution> {
  const timeZone = lookupTimeZoneName(latitude, longitude);
  const source: TimezoneSource = "geo-tz";

  const hasLocal = Boolean(options.localDate);
  const localMs = hasLocal ? parseLocalAsUtcMs(options.localDate as string, options.localTime) : null;

  // Reference instant for "current" offset when no local time is given.
  const referenceMs = localMs ?? Date.now();

  const computeOffset = (ms: number): number =>
    getUtcOffsetMinutesForTimeZone(timeZone, new Date(ms));

  // Two-pass resolution: offset at local-as-UTC, then re-evaluate at the
  // corrected UTC instant (handles DST transitions accurately).
  const off1 = computeOffset(referenceMs);
  const off2 = computeOffset(referenceMs - off1 * 60_000);
  const utcOffsetMinutes = off2;

  const dst = getTimeZoneDstInfo(timeZone, referenceMs - utcOffsetMinutes * 60_000);
  const standardUtcOffsetMinutes = dst.standardUtcOffsetMinutes;
  const hasDaylightSaving = dst.hasDaylightSaving;
  const isDaylightSavingActive =
    standardUtcOffsetMinutes != null ? utcOffsetMinutes !== standardUtcOffsetMinutes : false;

  const utcMs = referenceMs - utcOffsetMinutes * 60_000;
  const referenceTimeUtc = new Date(utcMs).toISOString();

  let utcDate: string | null = null;
  let utcTime: string | null = null;
  let utcIso: string | null = null;
  let localTimeWithOffset: string | null = null;

  if (localMs != null) {
    const d = new Date(utcMs);
    utcDate = `${d.getUTCFullYear()}-${pad2(d.getUTCMonth() + 1)}-${pad2(d.getUTCDate())}`;
    utcTime = `${pad2(d.getUTCHours())}:${pad2(d.getUTCMinutes())}:${pad2(d.getUTCSeconds())}`;
    utcIso = d.toISOString();
    const localTimeStr = options.localTime?.trim().replace(/(Z|[+-]\d{2}(?::?\d{2})?)\s*$/i, "").trim() || "00:00";
    localTimeWithOffset = appendOffsetToTime(localTimeStr, utcOffsetMinutes);
  }

  return {
    timeZone,
    utcOffsetMinutes,
    utcOffsetHours: utcOffsetMinutes / 60,
    utcOffsetString: utcOffsetStringFromMinutes(utcOffsetMinutes),
    standardUtcOffsetMinutes,
    hasDaylightSaving,
    isDaylightSavingActive,
    source,
    referenceTimeUtc,
    localDate: options.localDate ?? null,
    localTime: options.localTime ?? null,
    utcDate,
    utcTime,
    utcIso,
    localTimeWithOffset,
    utcMs,
  };
}

/**
 * Convenience: exact UTC offset in minutes for a birthplace + birth date/time.
 * Local (civil) birth time at the place; returns offset at the birth instant.
 */
export async function getTimezoneOffsetMinutes(
  latitude: number,
  longitude: number,
  localDate?: string | null,
  localTime?: string | null,
): Promise<number> {
  const res = await resolveTimezoneOffset(latitude, longitude, { localDate, localTime });
  return res.utcOffsetMinutes;
}
