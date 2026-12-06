/**
 * Sunrise, sunset and the daily timings of the Hindu day, for a place in India
 * (IST). Sunrise follows the traditional rule (centre of the Sun's disc, no
 * refraction), which is what panchangs use. Server-only.
 */

import path from "node:path";
import * as swe from "sweph";

const IST_MS = 5.5 * 3_600_000;

let ready = false;
function setup() {
  if (ready) return;
  swe.set_ephe_path(path.join(process.cwd(), "ephe"));
  ready = true;
}

const hhmm = (ms: number) => new Date(ms + IST_MS).toISOString().slice(11, 16);
const jdToMs = (jd: number) => (jd - 2440587.5) * 86_400_000;

/** Which eighth of the daylight each period falls in (1 = first), by weekday (0 = Sunday). */
const RAHU = [8, 2, 7, 5, 6, 4, 3];
const YAMA = [5, 4, 3, 2, 1, 7, 6];
const GULIKA = [7, 6, 5, 4, 3, 2, 1];

export interface DayTimes {
  date: string;
  weekday: number;
  sunrise: string;
  sunset: string;
  rahuKaal: [string, string];
  yamaganda: [string, string];
  gulika: [string, string];
  abhijit: [string, string];
}

export function dayTimes(date: string, lat: number, lon: number): DayTimes {
  setup();
  const [y, m, d] = date.split("-").map(Number);
  // Local midnight (IST) as a Julian day in UT.
  const startMs = Date.UTC(y, m - 1, d) - IST_MS;
  const startJd = startMs / 86_400_000 + 2440587.5;
  const geo: [number, number, number] = [lon, lat, 0];
  const find = (from: number, kind: number) => {
    const result = swe.rise_trans(from, swe.constants.SE_SUN, null, swe.constants.SEFLG_SWIEPH, kind | swe.constants.SE_BIT_HINDU_RISING, geo, 0, 0);
    if (result.error) throw new Error(result.error);
    return result.data;
  };
  const rise = find(startJd, swe.constants.SE_CALC_RISE);
  const set = find(rise, swe.constants.SE_CALC_SET);
  const riseMs = jdToMs(rise);
  const setMs = jdToMs(set);
  const part = (setMs - riseMs) / 8;
  const weekday = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  const slot = (n: number): [string, string] => [hhmm(riseMs + (n - 1) * part), hhmm(riseMs + n * part)];
  const muhurta = (setMs - riseMs) / 15;
  return {
    date,
    weekday,
    sunrise: hhmm(riseMs),
    sunset: hhmm(setMs),
    rahuKaal: slot(RAHU[weekday]),
    yamaganda: slot(YAMA[weekday]),
    gulika: slot(GULIKA[weekday]),
    abhijit: [hhmm(riseMs + 7 * muhurta), hhmm(riseMs + 8 * muhurta)],
  };
}
