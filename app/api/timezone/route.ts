/**
 * /api/timezone
 * ---------------------------------------------------------------------------
 * Auto-calculate timezone information from exact geographic coordinates.
 *
 * GET /api/timezone?lat=NUM&lon=NUM[&date=YYYY-MM-DD&time=HH:mm]
 *   Aliases accepted: `latitude` / `longitude`.
 *
 *   - Resolves the OFFICIAL POLITICAL IANA timezone name for the coordinate
 *     pair OFFLINE via `geo-tz` (e.g. "Asia/Kolkata" for any India / Kanda
 *     location). No timezone is estimated from longitude. No network API.
 *   - Computes the UTC offset in minutes for the reference instant
 *     (historical + daylight-saving aware via `Intl` tzdata; e.g. India
 *     always returns +05:30 / 330 minutes).
 *   - When `date` (and optional local `time`) is supplied, treats it as
 *     LOCAL civil time at the location and returns the converted UTC instant
 *     + `localTimeWithOffset`, and resolves the offset at that birth instant.
 *
 * Response 200: TimezoneResolution JSON (see lib/timezone.ts) + `ok: true`.
 * Response 400: { error } for missing/invalid coordinates.
 * ---------------------------------------------------------------------------
 */

import { NextRequest } from "next/server";
import { resolveTimezoneOffset } from "@/lib/timezone";

function badRequest(message: string): Response {
  return Response.json({ error: message }, { status: 400 });
}

function toNumber(value: string | null, name: string): number {
  if (value === null || value === "") throw new Error(`Missing required parameter "${name}".`);
  const n = Number(value);
  if (!Number.isFinite(n)) throw new Error(`Parameter "${name}" must be a number, got ${JSON.stringify(value)}.`);
  return n;
}

export async function GET(request: NextRequest): Promise<Response> {
  try {
    const params = request.nextUrl.searchParams;
    const latRaw = params.get("lat") ?? params.get("latitude");
    const lonRaw = params.get("lon") ?? params.get("longitude");
    const latitude = toNumber(latRaw, "lat");
    const longitude = toNumber(lonRaw, "lon");
    if (latitude < -90 || latitude > 90) throw new Error('Parameter "lat" must be within [-90, 90].');
    if (longitude < -180 || longitude > 180) throw new Error('Parameter "lon" must be within [-180, 180].');

    const localDate = params.get("date") ?? params.get("localDate") ?? null;
    const localTime = params.get("time") ?? params.get("localTime") ?? null;

    const resolution = await resolveTimezoneOffset(latitude, longitude, {
      localDate,
      localTime,
    });

    return Response.json({ ok: true, latitude, longitude, ...resolution });
  } catch (err) {
    return badRequest(err instanceof Error ? err.message : String(err));
  }
}
