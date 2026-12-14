import { NextRequest } from "next/server";
import { varshphal } from "@/lib/varshphal";

/** GET /api/varshphal?ts=<birth epoch ms>&lat=..&lon=..&lagna=0..11&year=YYYY */
export async function GET(request: NextRequest): Promise<Response> {
  const q = request.nextUrl.searchParams;
  const ts = Number(q.get("ts"));
  const lat = Number(q.get("lat"));
  const lon = Number(q.get("lon"));
  const lagna = Number(q.get("lagna"));
  const year = Number(q.get("year"));
  if (![ts, lat, lon, lagna, year].every(Number.isFinite) || !Number.isInteger(lagna) || lagna < 0 || lagna > 11 || Math.abs(lat) > 90 || Math.abs(lon) > 180 || year < 1900 || year > 2300) {
    return Response.json({ error: "Missing or invalid birth details." }, { status: 400 });
  }
  try {
    return Response.json(varshphal({ timestamp: ts, latitude: lat, longitude: lon, lagnaSignIndex: lagna }, year));
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Could not calculate." }, { status: 400 });
  }
}
