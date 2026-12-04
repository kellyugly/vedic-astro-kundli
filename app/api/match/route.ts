/**
 * /api/match
 * ---------------------------------------------------------------------------
 * ADVANCED MATCHMAKING ENGINE (Phase 2).
 *
 * POST /api/match   JSON body:
 *   {
 *     "boy":  { name?, date, time?, lat, lon, timezoneOffsetMinutes?, timezone? },
 *     "girl": { name?, date, time?, lat, lon, timezoneOffsetMinutes?, timezone? }
 *   }
 *   (aliases accepted: groom/bride; latitude/longitude for lat/lon.)
 *
 * GET /api/match    query params (prefixed):
 *   boy.date=&boy.time=&boy.lat=&boy.lon=&girl.date=&girl.time=&girl.lat=&girl.lon=
 *   (aliases bride.* / groom.*; flat boyDate/boyTime/... also accepted.)
 *
 * BIRTH TIME SEMANTICS (same as /api/kundli):
 *   `date`/`time` are LOCAL civil time at the birthplace. UTC offset is
 *   AUTO-RESOLVED offline from exact `lat`/`lon` + birth instant (IANA tz
 *   via geo-tz + Intl tzdata; DST/historical aware). Explicit overrides:
 *   embedded offset in time/date ("08:30+05:30"/"...Z"), or numeric
 *   `timezoneOffsetMinutes`. `time` optional (local 00:00). `lat`/`lon`
 *   geographic degrees, east-positive.
 *
 * Response 200:
 *   { ok, verdict, matchVerdict, score, totalScore, maxScore:36, ... }
 *   Full 36-point Ashta Koota breakdown (8 kootas) under `ashtaKoota` /
 *   `gunMilan` + `kootas`, DOSHA BHANGA summary, MANGLIK (Mangal Dosha)
 *   per partner + match, and per-person kundli. See lib/gun-milan.ts +
 *   lib/dosha.ts.
 * Response 400: { error } for missing/invalid inputs.
 * ---------------------------------------------------------------------------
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
  resolveTimezoneOffset,
} from "@/lib/timezone";
import {
  ASHTA_KOOTA_MAX_SCORE,
  matchFromKundli,
  moonPlacementFromKundli,
  type AshtaKootaResult,
  type MoonPlacement,
} from "@/lib/gun-milan";
import {
  computeManglikFromKundli,
  manglikMatch,
  type ManglikMatch,
  type ManglikResult,
} from "@/lib/dosha";

/* ---------------------------------------------------------------------------
 * Input
 * ------------------------------------------------------------------------- */

interface PersonInput {
  name?: string;
  date?: KundliDateInput;
  time?: KundliTimeInput;
  lat?: number | string;
  lon?: number | string;
  latitude?: number | string;
  longitude?: number | string;
  timezoneOffsetMinutes?: number | string;
  timezone?: string;
}

interface MatchRequestBody {
  boy?: PersonInput;
  girl?: PersonInput;
  groom?: PersonInput;
  bride?: PersonInput;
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

const DATE_RE = /(\d{4})[-/](\d{1,2})[-/](\d{1,2})/;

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

function embeddedLocalTimeOf(date: KundliDateInput): string | null {
  if (typeof date !== "string") return null;
  const s = date.trim();
  const m = s.match(DATE_RE);
  if (!m) return null;
  const rest = s.slice((m.index ?? 0) + m[0].length).trim();
  if (!rest) return null;
  const noOffset = rest.replace(/(Z|[+-]\d{2}(?::?\d{2})?)\s*$/i, "").trim();
  const timePart = noOffset.replace(/^[T\s]+/, "").trim();
  return timePart || null;
}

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

/* ---------------------------------------------------------------------------
 * Person -> Kundli (timezone-resolved)
 * ------------------------------------------------------------------------- */

interface PersonResult {
  name?: string;
  /** Echoed local birth data. */
  birth: {
    name?: string;
    date: string | null;
    time: string | null;
    latitude: number;
    longitude: number;
    timezoneOffsetMinutes: number | null;
    timezone: string | null;
  };
  /** Sidereal kundli (Lahiri). */
  kundli: Kundli;
  /** Moon placement used by Gun Milan. */
  moonPlacement: MoonPlacement;
  /** Manglik (Mangal Dosha) result. */
  manglik: ManglikResult;
}

async function personToKundli(person: PersonInput, role: string): Promise<{ kundli: Kundli; birth: PersonResult["birth"] }> {
  if (!person || typeof person !== "object") {
    throw new Error(`Missing "${role}" birth data.`);
  }
  const { date, time } = person;
  if (date === undefined || date === null || date === "") {
    throw new Error(`Missing required parameter "${role}.date".`);
  }
  const latValue = toNumber(
    person.lat ?? person.latitude,
    `${role}.lat`,
  );
  const lonValue = toNumber(
    person.lon ?? person.longitude,
    `${role}.lon`,
  );
  if (latValue < -90 || latValue > 90) throw new Error(`Parameter "${role}.lat" must be within [-90, 90].`);
  if (lonValue < -180 || lonValue > 180) throw new Error(`Parameter "${role}.lon" must be within [-180, 180].`);

  const originalTime: KundliTimeInput = time === undefined ? null : time;
  const timeStr = timeToString(originalTime);
  const localDate = localDateStringOf(date);

  const timeHasOffset = Boolean(timeStr && hasEmbeddedUtcOffset(timeStr));
  const dateHasOffset = typeof date === "string" && hasEmbeddedUtcOffset(date);
  const callerSpecifiedOffset = timeHasOffset || dateHasOffset;
  const explicitOffsetMinutes = toNumberOrNull(person.timezoneOffsetMinutes);

  let timeValue: KundliTimeInput = originalTime;
  let offsetMinutes: number | null = null;
  let timezoneName: string | null = typeof person.timezone === "string" ? person.timezone : null;
  const embeddedLocalTime = embeddedLocalTimeOf(date);

  if (timeStr !== null && localDate && !callerSpecifiedOffset) {
    if (explicitOffsetMinutes !== null) {
      offsetMinutes = explicitOffsetMinutes;
      timeValue = appendOffsetToTime(timeStr, offsetMinutes);
    } else {
      const timezone = await resolveTimezoneOffset(latValue, lonValue, { localDate, localTime: timeStr });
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
    const localTimeForResolution = embeddedLocalTime ?? "00:00";
    const timezone = await resolveTimezoneOffset(latValue, lonValue, { localDate, localTime: localTimeForResolution });
    offsetMinutes = timezone.utcOffsetMinutes;
    timeValue = timezone.localTimeWithOffset ?? appendOffsetToTime(localTimeForResolution, offsetMinutes);
    timezoneName = timezone.timeZone || timezoneName;
  } else if (explicitOffsetMinutes !== null) {
    offsetMinutes = explicitOffsetMinutes;
  }

  const kundli = calculateKundli(date, timeValue, latValue, lonValue);
  const birth: PersonResult["birth"] = {
    name: person.name,
    date: localDate ?? String(date),
    time: timeStr,
    latitude: latValue,
    longitude: lonValue,
    timezoneOffsetMinutes: offsetMinutes,
    timezone: timezoneName,
  };
  return { kundli, birth };
}

async function buildPerson(person: PersonInput, role: string): Promise<PersonResult> {
  const { kundli, birth } = await personToKundli(person, role);
  return {
    name: person.name,
    birth,
    kundli,
    moonPlacement: moonPlacementFromKundli(kundli),
    manglik: computeManglikFromKundli(kundli),
  };
}

/* ---------------------------------------------------------------------------
 * Match
 * ------------------------------------------------------------------------- */

interface MatchResultPayload {
  ok: true;
  verdict: AshtaKootaResult["verdict"];
  matchVerdict: AshtaKootaResult["verdict"];
  /** Final score 0..36 (after Dosha Bhanga). */
  score: number;
  totalScore: number;
  maxScore: number;
  scoreOutOf: number;
  /** Raw score before Dosha Bhanga cancellations. */
  rawScoreBeforeBhanga: number;
  system: "AshtaKoota";
  ashtaKoota: AshtaKootaResult;
  gunMilan: AshtaKootaResult;
  kootas: AshtaKootaResult["list"];
  doshaBhanga: AshtaKootaResult["doshaBhanga"];
  manglik: { boy: ManglikResult; girl: ManglikResult; match: ManglikMatch };
  boy: PersonResult;
  girl: PersonResult;
}

async function runMatch(body: MatchRequestBody): Promise<MatchResultPayload> {
  const boyInput = body.boy ?? body.groom;
  const girlInput = body.girl ?? body.bride;
  if (!boyInput) throw new Error('Missing required "boy" (or "groom") birth data.');
  if (!girlInput) throw new Error('Missing required "girl" (or "bride") birth data.');

  const [boy, girl] = await Promise.all([
    buildPerson(boyInput, "boy"),
    buildPerson(girlInput, "girl"),
  ]);

  const ashtaKoota = matchFromKundli(boy.kundli, girl.kundli);
  const manglikMatchResult = manglikMatch(boy.manglik, girl.manglik);

  return {
    ok: true,
    verdict: ashtaKoota.verdict,
    matchVerdict: ashtaKoota.verdict,
    score: ashtaKoota.totalScore,
    totalScore: ashtaKoota.totalScore,
    maxScore: ASHTA_KOOTA_MAX_SCORE,
    scoreOutOf: ASHTA_KOOTA_MAX_SCORE,
    rawScoreBeforeBhanga: ashtaKoota.rawTotalScore,
    system: "AshtaKoota",
    ashtaKoota,
    gunMilan: ashtaKoota,
    kootas: ashtaKoota.list,
    doshaBhanga: ashtaKoota.doshaBhanga,
    manglik: { boy: boy.manglik, girl: girl.manglik, match: manglikMatchResult },
    boy,
    girl,
  };
}

/* ---------------------------------------------------------------------------
 * HTTP
 * ------------------------------------------------------------------------- */

export async function POST(request: NextRequest): Promise<Response> {
  try {
    let body: MatchRequestBody = {};
    const contentType = request.headers.get("content-type") ?? "";
    if (contentType.includes("application/json")) {
      body = (await request.json()) as MatchRequestBody;
    }
    return Response.json(await runMatch(body));
  } catch (err) {
    return badRequest(err instanceof Error ? err.message : String(err));
  }
}

function pickPerson(params: URLSearchParams, prefixes: string[], flatPrefix: string): PersonInput {
  const get = (keys: string[]): string | undefined => {
    for (const k of keys) {
      const v = params.get(k);
      if (v !== null && v !== "") return v;
    }
    return undefined;
  };
  const name = get(prefixes.map((p) => `${p}.name`).concat(`${flatPrefix}Name`));
  const date = get(prefixes.map((p) => `${p}.date`).concat(`${flatPrefix}Date`, `${flatPrefix}.date`));
  const time = get(prefixes.map((p) => `${p}.time`).concat(`${flatPrefix}Time`, `${flatPrefix}.time`));
  const lat = get(prefixes.map((p) => `${p}.lat`).concat(`${flatPrefix}Lat`, `${flatPrefix}.lat`, ...prefixes.map((p) => `${p}.latitude`)));
  const lon = get(prefixes.map((p) => `${p}.lon`).concat(`${flatPrefix}Lon`, `${flatPrefix}.lon`, ...prefixes.map((p) => `${p}.longitude`)));
  const tz = get(prefixes.map((p) => `${p}.timezoneOffsetMinutes`).concat(`${flatPrefix}TimezoneOffsetMinutes`));
  const timezone = get(prefixes.map((p) => `${p}.timezone`).concat(`${flatPrefix}Timezone`));
  return { name, date, time, lat, lon, timezoneOffsetMinutes: tz, timezone };
}

export async function GET(request: NextRequest): Promise<Response> {
  try {
    const params = request.nextUrl.searchParams;
    const boy = pickPerson(params, ["boy", "groom"], "boy");
    const girl = pickPerson(params, ["girl", "bride"], "girl");
    return Response.json(await runMatch({ boy, girl }));
  } catch (err) {
    return badRequest(err instanceof Error ? err.message : String(err));
  }
}
