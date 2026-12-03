/**
 * /api/kundli
 * ---------------------------------------------------------------------------
 * Exposes lib/vedic-math `calculateKundli`.
 *
 * GET  /api/kundli?date=YYYY-MM-DD&time=HH:mm&lat=NUM&lon=NUM
 * POST /api/kundli   JSON body: { "date": ..., "time": ..., "lat": ..., "lon": ... }
 *
 * TIME SEMANTICS (hyper-local precision)
 *   `time` is LOCAL civil time at the birthplace. The UTC offset is
 *   AUTO-CALCULATED from the exact `lat`/`lon` (6-dp) + birth date/time
 *   (official political IANA timezone resolved OFFLINE via `geo-tz`,
 *   historical + daylight-saving aware; never estimated from longitude)
 *   and applied. India always resolves to Asia/Kolkata UTC+05:30.
 *
 *   Explicit forms override auto-calculation (unchanged legacy behavior):
 *     - time already has an embedded offset:  time=08:30+05:30 / 08:30Z
 *     - offset embedded in `date`:            date=1990-05-15T08:30+05:30
 *     - `timezoneOffsetMinutes` supplied (number of minutes east of UTC)
 *   `date` + `time` with NO offset anywhere and no `timezoneOffsetMinutes`
 *   are treated as local time at the place. `lat`/`lon` are geographic
 *   degrees; `lon` east-positive. `time` optional (defaults to 00:00
 *   local at the place). Aliases accepted: `latitude`/`longitude`.
 *
 * BIRTH RECORD additions (accepted + echoed back under `birth`/`birthRecord`)
 *   `name`, `placeLabel`, `administrativeHierarchy`, `timezone`,
 *   `timezoneOffsetMinutes`, `timezoneOffset`, `hasDaylightSaving`,
 *   `isDaylightSavingActive`, `place`, `utcIso`, `localTimeWithOffset`.
 *   `placeLabel` + `administrativeHierarchy` are stored in the birth record.
 *
 * Response 200: Kundli JSON (sidereal planets — Lahiri ayanamsa — ascendant,
 *   moon nakshatra, ayanamsa, LST, ...) + `birth` + `birthRecord` +
 *   `timezone`. Kundli fields are also spread at top level and nested
 *   under `kundli`. Response 400: { error } for missing/invalid inputs.
 * -------------------------------------------------------------------------
 */

import { NextRequest } from "next/server";
import {
  calculateKundli,
  type Kundli,
  type KundliDateInput,
  type KundliTimeInput,
} from "@/lib/vedic-math";
import {
  appendOffsetToTime,
  hasEmbeddedUtcOffset,
  parseLocalAsUtcMs,
  resolveTimezoneOffset,
  utcOffsetStringFromMinutes,
  type TimezoneResolution,
} from "@/lib/timezone";
import type { AdministrativeHierarchy } from "@/lib/geo";
import type { BirthRecord } from "@/lib/birth-record";

interface KundliRequestBody {
  name?: string;
  date?: KundliDateInput;
  time?: KundliTimeInput;
  lat?: number | string;
  lon?: number | string;
  latitude?: number | string;
  longitude?: number | string;
  /** Auto-calculated UTC offset (minutes east of UTC); overrides API lookup. */
  timezoneOffsetMinutes?: number | string;
  /** IANA timezone name, stored in the birth record. */
  timezone?: string;
  /** Canonical "Village, Tehsil, District, State". Stored in the birth record. */
  placeLabel?: string;
  /** Administrative hierarchy (tehsil = Admin Level 3). Stored in the record. */
  administrativeHierarchy?: AdministrativeHierarchy;
  /** Optional full place object (label + hierarchy + coordinates + timezone). */
  place?: Partial<BirthRecord> & { label?: string; administrativeHierarchy?: AdministrativeHierarchy };
  /** Whether coordinates were refined to an exact house pin (6-dp). */
  preciseCoordinates?: boolean;
  /** Whether the zone observes daylight saving (stored; not recomputed). */
  hasDaylightSaving?: boolean;
  /** Whether daylight saving is active (stored; not recomputed). */
  isDaylightSavingActive?: boolean;
}

function badRequest(message: string): Response {
  return Response.json({ error: message }, { status: 400 });
}

function toNumber(value: number | string | null | undefined, name: string): number {
  if (value === null || value === undefined || value === "") {
    throw new Error(`Missing required parameter "${name}".`);
  }
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(n)) {
    throw new Error(`Parameter "${name}" must be a number, got ${JSON.stringify(value)}.`);
  }
  return n;
}

function toNumberOrNull(value: number | string | null | undefined): number | null {
  if (value === null || value === undefined || value === "") return null;
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) ? n : null;
}

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

/** Normalize `time` (number hours / string / null) to a string. */
function timeToString(time: KundliTimeInput | null | undefined): string | null {
  if (time === null || time === undefined || time === "") return null;
  if (typeof time === "number") {
    if (!Number.isFinite(time)) return null;
    const total = ((time % 24) + 24) % 24;
    let h = Math.floor(total);
    let m = Math.round((total - h) * 60);
    if (m === 60) { m = 0; h = (h + 1) % 24; }
    return `${pad2(h)}:${pad2(m)}`;
  }
  if (time instanceof Date) {
    return `${pad2(time.getUTCHours())}:${pad2(time.getUTCMinutes())}:${pad2(time.getUTCSeconds())}`;
  }
  const s = String(time).trim();
  return s === "" ? null : s;
}

const DATE_RE = /(\d{4})[-/](\d{1,2})[-/](\d{1,2})/;

/**
 * Extract embedded LOCAL time-of-day from a datetime string
 * ("YYYY-MM-DDTHH:mm[:ss]", optional trailing UTC offset stripped).
 * Returns null for pure-date strings / non-string inputs.
 */
function embeddedLocalTimeOf(date: KundliDateInput): string | null {
  if (typeof date !== "string") return null;
  const s = date.trim();
  const m = s.match(DATE_RE);
  if (!m) return null;
  const rest = s.slice((m.index ?? 0) + m[0].length).trim();
  if (!rest) return null;
  // Strip an embedded UTC offset tail (caller-specified offset case).
  const noOffset = rest.replace(/(Z|[+-]\d{2}(?::?\d{2})?)\s*$/i, "").trim();
  const timePart = noOffset.replace(/^[T\s]+/, "").trim();
  return timePart || null;
}

/** Extract local calendar date "YYYY-MM-DD" from a Kundli date input. */
function localDateStringOf(date: KundliDateInput): string | null {
  if (typeof date === "string") {
    const m = date.trim().match(DATE_RE);
    if (!m) return null;
    return `${m[1]}-${pad2(Number(m[2]))}-${pad2(Number(m[3]))}`;
  }
  if (typeof date === "number" && Number.isFinite(date)) {
    const d = new Date(date);
    return `${d.getUTCFullYear()}-${pad2(d.getUTCMonth() + 1)}-${pad2(d.getUTCDate())}`;
  }
  if (date instanceof Date && !Number.isNaN(date.getTime())) {
    return `${date.getUTCFullYear()}-${pad2(date.getUTCMonth() + 1)}-${pad2(date.getUTCDate())}`;
  }
  return null;
}

interface RunResult {
  kundli: Kundli;
  birth: BirthRecord & { lat: number; lon: number };
  timezone: TimezoneResolution | null;
}

async function runKundli(input: KundliRequestBody): Promise<RunResult> {
  const { date, time, lat, lon, latitude, longitude } = input;

  if (date === undefined || date === null || date === "") {
    throw new Error('Missing required parameter "date".');
  }

  const latValue = toNumber(
    lat ?? latitude ?? input.place?.latitude,
    lat !== undefined ? "lat" : latitude !== undefined ? "latitude" : "lat",
  );
  const lonValue = toNumber(
    lon ?? longitude ?? input.place?.longitude,
    lon !== undefined ? "lon" : longitude !== undefined ? "longitude" : "lon",
  );

  // `time` may be omitted entirely (midnight); null/"" also mean midnight.
  const originalTime: KundliTimeInput = time === undefined ? null : time;
  const timeStr = timeToString(originalTime);
  const localDate = localDateStringOf(date);

  /* ---- Hyper-local precision: auto-calculate timezone offset ---------- */

  const timeHasOffset = Boolean(timeStr && hasEmbeddedUtcOffset(timeStr));
  const dateHasOffset = typeof date === "string" && hasEmbeddedUtcOffset(date);
  const callerSpecifiedOffset = timeHasOffset || dateHasOffset;
  const explicitOffsetMinutes = toNumberOrNull(input.timezoneOffsetMinutes);

  let timeValue: KundliTimeInput = originalTime;
  let timezone: TimezoneResolution | null = null;

  // Applied UTC offset (minutes east of UTC) for the birth record.
  let offsetMinutes: number | null = null;
  let timezoneName = typeof input.timezone === "string" ? input.timezone : "";

  // Local time-of-day embedded in a datetime string (no offset), if any.
  const embeddedLocalTime = embeddedLocalTimeOf(date);

  if (timeStr !== null && localDate && !callerSpecifiedOffset) {
    if (explicitOffsetMinutes !== null) {
      // Caller already auto-calculated / supplied the offset; no API call.
      offsetMinutes = explicitOffsetMinutes;
      timeValue = appendOffsetToTime(timeStr, offsetMinutes);
    } else {
      // AUTO-CALCULATE timezone offset from exact coordinates + birth instant.
      // Official political IANA timezone via geo-tz; no longitude estimation.
      timezone = await resolveTimezoneOffset(latValue, lonValue, { localDate, localTime: timeStr });
      offsetMinutes = timezone.utcOffsetMinutes;
      timeValue = timezone.localTimeWithOffset ?? appendOffsetToTime(timeStr, offsetMinutes);
      timezoneName = timezone.timeZone || timezoneName;
    }
  } else if (
    timeStr === null &&
    localDate &&
    !callerSpecifiedOffset &&
    typeof date === "string" &&
    explicitOffsetMinutes === null
  ) {
    // `time` param omitted + no caller offset + string date:
    // local time at the place (embedded time-of-day in `date`, else local
    // 00:00), converted to UTC with the correct offset. `time` defaults to
    // 00:00 LOCAL at the place.
    const localTimeForResolution = embeddedLocalTime ?? "00:00";
    timezone = await resolveTimezoneOffset(latValue, lonValue, { localDate, localTime: localTimeForResolution });
    offsetMinutes = timezone.utcOffsetMinutes;
    timeValue = timezone.localTimeWithOffset ?? appendOffsetToTime(localTimeForResolution, offsetMinutes);
    timezoneName = timezone.timeZone || timezoneName;
  } else if (explicitOffsetMinutes !== null) {
    // Stored in the record; nothing to embed.
    offsetMinutes = explicitOffsetMinutes;
  }
  // callerSpecifiedOffset case: vedic-math applies the embedded offset.

  const kundli = calculateKundli(date, timeValue, latValue, lonValue);

  /* ---- Birth record ---------------------------------------------------- */

  const place = input.place ?? {};
  const placeLabel =
    input.placeLabel ??
    (typeof place.placeLabel === "string" ? place.placeLabel : undefined) ??
    (typeof place.label === "string" ? place.label : undefined) ??
    "";
  const administrativeHierarchy =
    input.administrativeHierarchy ?? place.administrativeHierarchy ?? undefined;

  // Converted UTC instant (two-pass DST-aware resolution when available).
  let utcIso = timezone?.utcIso ?? undefined;
  let localTimeWithOffset = timezone?.localTimeWithOffset ?? undefined;
  if (!utcIso && localDate && timeStr) {
    const localMs = parseLocalAsUtcMs(localDate, timeStr);
    if (localMs != null && offsetMinutes != null) {
      utcIso = new Date(localMs - offsetMinutes * 60_000).toISOString();
    }
  }
  if (!localTimeWithOffset && timeStr && offsetMinutes != null) {
    localTimeWithOffset = appendOffsetToTime(timeStr, offsetMinutes);
  }

  const birth: BirthRecord & { lat: number; lon: number } = {
    name: input.name,
    date: localDate ?? String(date),
    time: timeStr,
    latitude: latValue,
    longitude: lonValue,
    lat: latValue,
    lon: lonValue,
    // Hyper-local precision: Place Label + Administrative Hierarchy.
    placeLabel,
    administrativeHierarchy: administrativeHierarchy ?? {
      village: "",
      tehsil: "",
      district: "",
      state: "",
      country: "",
      countryCode: "",
    },
    // Auto-calculated timezone from exact coordinates.
    timezone: timezoneName || undefined,
    timezoneOffsetMinutes: offsetMinutes ?? undefined,
    timezoneOffset: offsetMinutes != null ? utcOffsetStringFromMinutes(offsetMinutes) : undefined,
    hasDaylightSaving: timezone?.hasDaylightSaving ?? input.hasDaylightSaving,
    isDaylightSavingActive: timezone?.isDaylightSavingActive ?? input.isDaylightSavingActive,
    utcIso,
    localTimeWithOffset,
  };

  return { kundli, birth, timezone };
}

function jsonResponse(result: RunResult): Response {
  const { kundli, birth, timezone } = result;
  // Spread fields at top level for convenience AND nest under `kundli`.
  return Response.json({
    ok: true,
    ...kundli,
    kundli,
    birth,
    birthRecord: birth,
    timezone,
  });
}

export async function GET(request: NextRequest): Promise<Response> {
  try {
    const params = request.nextUrl.searchParams;
    const input: KundliRequestBody = {
      date: params.get("date") ?? undefined,
      time: params.get("time") ?? undefined,
      lat: params.get("lat") ?? undefined,
      lon: params.get("lon") ?? undefined,
      latitude: params.get("latitude") ?? undefined,
      longitude: params.get("longitude") ?? undefined,
      timezoneOffsetMinutes: params.get("timezoneOffsetMinutes") ?? undefined,
      timezone: params.get("timezone") ?? undefined,
      placeLabel: params.get("placeLabel") ?? undefined,
    };
    return jsonResponse(await runKundli(input));
  } catch (err) {
    return badRequest(err instanceof Error ? err.message : String(err));
  }
}

export async function POST(request: NextRequest): Promise<Response> {
  try {
    let body: KundliRequestBody = {};
    const contentType = request.headers.get("content-type") ?? "";
    if (contentType.includes("application/json")) {
      body = (await request.json()) as KundliRequestBody;
    } else {
      // Fall back to query params for non-JSON POSTs.
      const params = request.nextUrl.searchParams;
      body = {
        date: params.get("date") ?? undefined,
        time: params.get("time") ?? undefined,
        lat: params.get("lat") ?? undefined,
        lon: params.get("lon") ?? undefined,
        latitude: params.get("latitude") ?? undefined,
        longitude: params.get("longitude") ?? undefined,
        timezoneOffsetMinutes: params.get("timezoneOffsetMinutes") ?? undefined,
        timezone: params.get("timezone") ?? undefined,
        placeLabel: params.get("placeLabel") ?? undefined,
      };
    }
    return jsonResponse(await runKundli(body));
  } catch (err) {
    return badRequest(err instanceof Error ? err.message : String(err));
  }
}
