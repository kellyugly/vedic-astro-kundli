/** Varshphal: the yearly chart cast for the moment the Sun returns to its birth position. Server only. */

import { calculateKundli, calculateSky, type Kundli } from "./vedic-math.ts";
import { rashiLord } from "./gun-milan.ts";

const DAY = 86_400_000;
const parts = (ms: number) => {
  const iso = new Date(ms).toISOString();
  return { date: iso.slice(0, 10), time: `${iso.slice(11, 19)}+00:00` };
};
const sunAt = (ms: number) => {
  const { date, time } = parts(ms);
  return calculateSky(date, time).siderealPlanets.Sun.siderealLongitude;
};

/** The moment (ms) the Sun is back at the birth longitude in `year`. */
export function solarReturn(birthMs: number, year: number): number {
  const target = sunAt(birthMs);
  const birthYear = new Date(birthMs).getUTCFullYear();
  const guess = birthMs + (year - birthYear) * 365.2422 * DAY;
  const gap = (ms: number) => ((sunAt(ms) - target + 540) % 360) - 180;
  let lo = guess - 3 * DAY;
  let hi = guess + 3 * DAY;
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    if (gap(mid) < 0) lo = mid;
    else hi = mid;
  }
  return Math.round((lo + hi) / 2);
}

export interface Varshphal {
  year: number;
  age: number;
  returnTime: string;
  lagna: { sign: string; signIndex: number };
  muntha: { sign: string; signIndex: number; house: number; lord: string; lordHouse: number };
  planets: { name: string; sign: string; house: number }[];
}

export function varshphal(natal: { timestamp: number; latitude: number; longitude: number; lagnaSignIndex: number }, year: number): Varshphal {
  const ms = solarReturn(natal.timestamp, year);
  const { date, time } = parts(ms);
  const k: Kundli = calculateKundli(date, time, natal.latitude, natal.longitude);
  const age = year - new Date(natal.timestamp).getUTCFullYear();
  const lagna = k.ascendant.signIndex;
  const munthaSign = (natal.lagnaSignIndex + age) % 12;
  const house = (sign: number) => ((sign - lagna + 12) % 12) + 1;
  const lord = rashiLord(munthaSign);
  const names = ["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn", "Rahu", "Ketu"] as const;
  return {
    year,
    age,
    returnTime: new Date(ms).toISOString(),
    lagna: { sign: k.ascendant.sign, signIndex: lagna },
    muntha: { sign: ZODIAC[munthaSign], signIndex: munthaSign, house: house(munthaSign), lord, lordHouse: house(k.siderealPlanets[lord].signIndex) },
    planets: names.map((name) => ({ name, sign: k.siderealPlanets[name].sign, house: house(k.siderealPlanets[name].signIndex) })),
  };
}

const ZODIAC = ["Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo", "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces"];
