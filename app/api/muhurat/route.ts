import { NextRequest } from "next/server";
import { calculateSky } from "@/lib/vedic-math";
import { dayTimes } from "@/lib/day-times";
import { PURPOSES, nakshatraOf, problems, tithiOf, type Purpose } from "@/lib/muhurat";

/** GET /api/muhurat?purpose=wedding&from=YYYY-MM-DD&days=1..120: the days that pass the rules, with the day's timings (New Delhi). */
export async function GET(request: NextRequest): Promise<Response> {
  const q = request.nextUrl.searchParams;
  const purpose = q.get("purpose") as Purpose;
  const from = q.get("from") ?? "";
  const days = Number(q.get("days") ?? 90);
  if (!PURPOSES.includes(purpose) || !/^\d{4}-\d{2}-\d{2}$/.test(from) || !Number.isInteger(days) || days < 1 || days > 120) {
    return Response.json({ error: "Give a purpose, a start date and 1 to 120 days." }, { status: 400 });
  }
  try {
    const good = [];
    for (let i = 0; i < days; i++) {
      const t = Date.parse(`${from}T00:00:00Z`) + i * 86_400_000;
      const date = new Date(t).toISOString().slice(0, 10);
      const sky = calculateSky(date, "06:00+05:30").siderealPlanets;
      const s = { weekday: new Date(t).getUTCDay(), sunLongitude: sky.Sun.siderealLongitude, moonLongitude: sky.Moon.siderealLongitude };
      if (problems(purpose, s).length) continue;
      const times = dayTimes(date, 28.6139, 77.209);
      good.push({ date, weekday: s.weekday, tithi: tithiOf(s), nakshatra: nakshatraOf(s), abhijit: times.abhijit, rahuKaal: times.rahuKaal, sunrise: times.sunrise });
    }
    return Response.json({ purpose, from, days, good }, { headers: { "Cache-Control": "public, s-maxage=3600" } });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Could not calculate." }, { status: 400 });
  }
}
