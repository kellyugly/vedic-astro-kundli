import { NextRequest } from "next/server";
import { dayTimes } from "@/lib/day-times";

/** GET /api/day?date=YYYY-MM-DD[&lat=..&lon=..]: sunrise, sunset and daily timings (IST, default New Delhi). */
export async function GET(request: NextRequest): Promise<Response> {
  const params = request.nextUrl.searchParams;
  const date = params.get("date") ?? "";
  const lat = Number(params.get("lat") ?? 28.6139);
  const lon = Number(params.get("lon") ?? 77.209);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 66 || Math.abs(lon) > 180) {
    return Response.json({ error: "Give a date as YYYY-MM-DD and a place within the latitudes where the Sun rises and sets daily." }, { status: 400 });
  }
  try {
    return Response.json(dayTimes(date, lat, lon));
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Could not calculate the day." }, { status: 400 });
  }
}
