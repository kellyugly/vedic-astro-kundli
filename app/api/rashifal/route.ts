import { NextRequest } from "next/server";
import { calculateKundli, type Kundli } from "@/lib/vedic-math";
import { dayReading, gochara, type Rating } from "@/lib/horoscope";

/**
 * GET /api/rashifal?rashi=0..11&from=YYYY-MM-DD&days=1..366
 * The day-by-day reading for a Moon sign over a period (New Delhi, sky at sunrise, 06:00 IST),
 * plus the dates the slow planets change sign.
 */
const SLOW = ["Jupiter", "Saturn", "Rahu", "Ketu"] as const;
const FAST = ["Sun", "Mars", "Mercury", "Venus"] as const;
const dayMs = 86_400_000;

export async function GET(request: NextRequest): Promise<Response> {
  const q = request.nextUrl.searchParams;
  const rashi = Number(q.get("rashi"));
  const from = q.get("from") ?? "";
  const days = Number(q.get("days") ?? 31);
  if (!Number.isInteger(rashi) || rashi < 0 || rashi > 11 || !/^\d{4}-\d{2}-\d{2}$/.test(from) || !Number.isInteger(days) || days < 1 || days > 366) {
    return Response.json({ error: "Give rashi 0-11, a start date and 1 to 366 days." }, { status: 400 });
  }
  try {
    const skies: { date: string; weekday: number; sky: Kundli }[] = [];
    for (let i = 0; i < days; i++) {
      const t = Date.parse(`${from}T00:00:00Z`) + i * dayMs;
      const date = new Date(t).toISOString().slice(0, 10);
      skies.push({ date, weekday: new Date(t).getUTCDay(), sky: calculateKundli(date, "06:00+05:30", 28.6139, 77.209) });
    }
    const out = skies.map(({ date, weekday, sky }) => {
      const reading = dayReading(sky, sky, rashi, weekday, null);
      return { date, moonHouse: reading.moonHouse, areas: Object.fromEntries(reading.areas.map((a) => [a.title, a.rating])) as Record<string, Rating> };
    });
    // Where each planet sits (as a house from the Moon sign) and when that changes.
    const changes: { planet: string; date: string; house: number; result: string; sign: number }[] = [];
    const last = new Map<string, number>();
    skies.forEach(({ date, sky }, i) => {
      const transits = gochara(sky, rashi);
      for (const planet of [...SLOW, ...FAST]) {
        const sign = sky.siderealPlanets[planet].signIndex;
        if (last.get(planet) !== sign) {
          const t = transits.find((x) => x.planet === planet)!;
          if (i === 0 || last.has(planet)) changes.push({ planet, date, house: t.house, result: t.result, sign });
          last.set(planet, sign);
        }
      }
    });
    return Response.json({ rashi, from, days: out, changes }, { headers: { "Cache-Control": "public, s-maxage=3600" } });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Could not calculate." }, { status: 400 });
  }
}
