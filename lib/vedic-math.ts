/**
 * lib/vedic-math.ts
 * ---------------------------------------------------------------------------
 * Vedic (Jyotish) astronomical mathematics built on top of `astronomy-engine`.
 *
 * Core export:
 *   calculateKundli(date, time, lat, lon) -> Kundli
 *
 * What it computes
 *   - Sidereal planets (Lahiri Ayanamsa): apparent geocentric ecliptic
 *     longitudes from astronomy-engine, converted from the tropical zodiac to
 *     the sidereal zodiac by subtracting the Lahiri (Chitrapaksha) ayanamsa.
 *   - Ascendant / Lagna: ecliptic-of-date longitude rising on the eastern
 *     horizon, derived from Local Sidereal Time (LST = Greenwich apparent
 *     sidereal time + observer longitude), latitude and true obliquity.
 *     Both tropical and sidereal values are returned.
 *   - Moon Nakshatra: the 27-fold lunar mansion of the sidereal Moon
 *     (Ashwini ... Revati), including pada (quarter), index, lord, and the
 *     Moon's position within the nakshatra.
 *
 * Time system
 *   `date` + `time` are interpreted as **UTC** (Universal Time) unless an
 *   explicit UTC offset is embedded in the strings (e.g. "1990-05-15" +
 *   "14:30+05:30", or ISO "1990-05-15T14:30:00+05:30"). No civil-timezone
 *   database is applied; callers in a local timezone must convert to UTC (or
 *   include an offset) themselves. `lon` is geographic longitude, east
 *   positive, used for LST; it is NOT used to infer a timezone.
 *
 * Conventions
 *   - All angles are in degrees; longitudes are normalized to [0, 360).
 *   - Ecliptic longitude is apparent geocentric, ecliptic-of-date.
 *   - Tropical longitude minus sidereal longitude == ayanamsa (mod 360).
 *   - Latitude `lat` is geographic degrees north (+) / south (-), [-90, 90].
 *   - Longitude `lon` is geographic degrees east (+) / west (-).
 * ---------------------------------------------------------------------------
 */

import * as Astronomy from "astronomy-engine";

/* ---------------------------------------------------------------------------
 * Constants
 * ------------------------------------------------------------------------- */

/** Full circle in degrees. */
export const DEGREES_IN_CIRCLE = 360;

/** Degrees in one zodiac sign (rashi). */
export const DEGREES_PER_SIGN = 30;

/** Number of zodiac signs (rashis). */
export const SIGN_COUNT = 12;

/** Number of lunar mansions (nakshatras). */
export const NAKSHATRA_COUNT = 27;

/** Angular width of one nakshatra in degrees (360 / 27 = 13°20'). */
export const NAKSHATRA_SPAN_DEG = DEGREES_IN_CIRCLE / NAKSHATRA_COUNT;

/** Angular width of one nakshatra pada (quarter) in degrees (3°20'). */
export const PADA_SPAN_DEG = NAKSHATRA_SPAN_DEG / 4;

/** Hours in a full sidereal day. */
export const HOURS_PER_DAY = 24;

/** Days in a Julian year. */
export const JULIAN_YEAR_DAYS = 365.25;

/** Days in a Julian century. */
export const JULIAN_CENTURY_DAYS = 36525;

/* ---------------------------------------------------------------------------
 * Lahiri Ayanamsa (Chitrapaksha)
 *
 * The Lahiri ayanamsa is the angular offset between the tropical and sidereal
 * zodiacs. siderealLongitude = tropicalLongitude - ayanamsa (mod 360).
 *
 * The sidereal zodiac is anchored so that the star Spica (Chitra, alpha
 * Virginis) sits at 180 deg sidereal longitude. Official Lahiri tables
 * (e.g. the Indian Calendar Reform Committee, 1955; Swiss Ephemeris
 * SE_SIDM_LAHIRI) publish a smooth value; we use the widely cited anchor and
 * general precession rate:
 *
 *   value(J2000.0) = 23 deg 51' 11.0"  = 23.85305556 deg
 *   rate           = 50.2564 arcsec / Julian year  (Indian Astronomical
 *                    Ephemeris precession; ~1 deg / 71.6 yr)
 *
 * J2000.0 = 2000-01-01 12:00 TT. Time is taken from astronomy-engine's
 * Terrestrial Time (AstroTime.tt, days since J2000.0 TT).
 * ------------------------------------------------------------------------- */

/** Ayanamsa name. */
export const AYANAMSA_NAME = "Lahiri";

/** Lahiri ayanamsa at J2000.0 in degrees (23°51'11.0"). */
export const LAHIRI_AYANAMSA_J2000_DEG = 23.85305556;

/** General precession in longitude, arcseconds per Julian year. */
export const LAHIRI_PRECESSION_ARCSEC_PER_YEAR = 50.2564;

/** General precession in longitude, degrees per Julian year. */
export const LAHIRI_PRECESSION_DEG_PER_YEAR =
  LAHIRI_PRECESSION_ARCSEC_PER_YEAR / 3600;

/* ---------------------------------------------------------------------------
 * Zodiac signs (rashis) — sidereal, Aries = 0
 * ------------------------------------------------------------------------- */

export const ZODIAC_SIGNS = [
  "Aries",
  "Taurus",
  "Gemini",
  "Cancer",
  "Leo",
  "Virgo",
  "Libra",
  "Scorpio",
  "Sagittarius",
  "Capricorn",
  "Aquarius",
  "Pisces",
] as const;

export type ZodiacSign = (typeof ZODIAC_SIGNS)[number];

/* ---------------------------------------------------------------------------
 * Nakshatras — 27 lunar mansions, Ashwini = 0 at sidereal 0° Aries
 * ------------------------------------------------------------------------- */

export const NAKSHATRAS = [
  "Ashwini",
  "Bharani",
  "Krittika",
  "Rohini",
  "Mrigashira",
  "Ardra",
  "Punarvasu",
  "Pushya",
  "Ashlesha",
  "Magha",
  "Purva Phalguni",
  "Uttara Phalguni",
  "Hasta",
  "Chitra",
  "Swati",
  "Vishakha",
  "Anuradha",
  "Jyeshtha",
  "Mula",
  "Purva Ashadha",
  "Uttara Ashadha",
  "Shravana",
  "Dhanishta",
  "Shatabhisha",
  "Purva Bhadrapada",
  "Uttara Bhadrapada",
  "Revati",
] as const;

export type NakshatraName = (typeof NAKSHATRAS)[number];

/**
 * Nakshatra ruling planets (Vimshottari dasa lords), repeating every 9.
 * Order begins with Ketu for Ashwini.
 */
export const NAKSHATRA_LORDS = [
  "Ketu",
  "Venus",
  "Sun",
  "Moon",
  "Mars",
  "Rahu",
  "Jupiter",
  "Saturn",
  "Mercury",
] as const;

/* ---------------------------------------------------------------------------
 * Types
 * ------------------------------------------------------------------------- */

/** A sidereal body in a kundli. */
export type SiderealPlanetName =
  | "Sun"
  | "Moon"
  | "Mercury"
  | "Venus"
  | "Mars"
  | "Jupiter"
  | "Saturn"
  | "Uranus"
  | "Neptune"
  | "Pluto"
  | "Rahu"
  | "Ketu";

export interface SiderealPlanet {
  /** Body name. */
  name: SiderealPlanetName;
  /**
   * Sidereal ecliptic longitude, Lahiri ayanamsa applied, degrees [0, 360).
   * (Alias of `siderealLongitude`.)
   */
  longitude: number;
  /** Sidereal ecliptic longitude, degrees [0, 360). */
  siderealLongitude: number;
  /** Apparent geocentric tropical ecliptic longitude, degrees [0, 360). */
  tropicalLongitude: number;
  /** Geocentric ecliptic latitude, degrees. */
  latitude: number;
  /** Ayanamsa subtracted for this body at this instant, degrees. */
  ayanamsa: number;
  /** Sidereal zodiac sign name. */
  sign: ZodiacSign;
  /** Sidereal zodiac sign index, 0 (Aries) .. 11 (Pisces). */
  signIndex: number;
  /** Degrees within the sidereal sign, [0, 30). */
  degreeInSign: number;
  /** Nakshatra name at this body's sidereal longitude. */
  nakshatra: NakshatraName;
  /** Nakshatra index, 0 (Ashwini) .. 26 (Revati). */
  nakshatraIndex: number;
  /** Nakshatra pada, 1 .. 4. */
  pada: number;
}

export interface Ascendant {
  /** Sidereal (Lahiri) longitude of the ascendant, degrees [0, 360). */
  siderealLongitude: number;
  /** Alias of `siderealLongitude`. */
  longitude: number;
  /** Tropical longitude of the ascendant, degrees [0, 360). */
  tropicalLongitude: number;
  /** Ecliptic latitude of the ascendant (always 0; on the ecliptic). */
  latitude: 0;
  /** Sidereal zodiac sign name. */
  sign: ZodiacSign;
  /** Sidereal zodiac sign index, 0 .. 11. */
  signIndex: number;
  /** Degrees within the sidereal sign, [0, 30). */
  degreeInSign: number;
  /** Right ascension of the midheaven (LST in degrees), [0, 360). */
  ramc: number;
}

export interface NakshatraInfo {
  /** Nakshatra name. */
  name: NakshatraName;
  /** Nakshatra index, 0 (Ashwini) .. 26 (Revati). */
  index: number;
  /** Alias of `index`. */
  nakshatraIndex: number;
  /** Pada (quarter) within the nakshatra, 1 .. 4. */
  pada: number;
  /** Ruling planet (Vimshottari lord). */
  lord: string;
  /** Sidereal ecliptic longitude used, degrees [0, 360). */
  longitude: number;
  /** Degrees elapsed into the nakshatra, [0, NAKSHATRA_SPAN_DEG). */
  degreesInNakshatra: number;
  /** Fraction elapsed into the nakshatra, [0, 1). */
  fractionInNakshatra: number;
  /** Angular width of one nakshatra, degrees. */
  spanDeg: number;
  /** Angular width of one pada, degrees. */
  padaSpanDeg: number;
}

export interface AyanamsaInfo {
  /** "Lahiri". */
  name: string;
  /** Ayanamsa at this instant, degrees. */
  value: number;
  /** Alias of `value`. */
  degrees: number;
  /** Ayanamsa at J2000.0, degrees. */
  atJ2000: number;
  /** Precession rate, arcsec per Julian year. */
  precessionArcsecPerYear: number;
}

export interface Kundli {
  /** Computed instant, ISO 8601 UTC (millisecond precision). */
  date: string;
  /** Computed instant, Unix epoch milliseconds. */
  timestamp: number;
  /** Time system used for `date`. */
  timeSystem: "UTC";
  /** Observer geographic latitude, degrees north (+). */
  latitude: number;
  /** Observer geographic longitude, degrees east (+). */
  longitude: number;
  /** Ayanamsa details. */
  ayanamsa: AyanamsaInfo;
  /** Local apparent sidereal time, hours [0, 24). */
  lst: number;
  /** Local apparent sidereal time, degrees [0, 360). */
  lstDegrees: number;
  /** Greenwich apparent sidereal time, hours [0, 24). */
  gast: number;
  /** True obliquity of the ecliptic at this instant, degrees. */
  obliquity: number;
  /** Sidereal planets keyed by body name. */
  siderealPlanets: Record<SiderealPlanetName, SiderealPlanet>;
  /** Sidereal planets as a list (classical order, then Rahu, Ketu). */
  planets: SiderealPlanet[];
  /** Ascendant / Lagna (from LST). */
  ascendant: Ascendant;
  /** Sidereal longitude of the ascendant, degrees [0, 360). */
  ascendantLongitude: number;
  /** Nakshatra of the sidereal Moon. */
  moonNakshatra: NakshatraInfo;
  /** Nakshatra name of the sidereal Moon. */
  moonNakshatraName: NakshatraName;
  /** Alias of `moonNakshatra`. */
  nakshatra: NakshatraInfo;
  /** Sidereal ecliptic longitude of the Moon, degrees [0, 360). */
  moonSiderealLongitude: number;
  /** Sidereal ecliptic longitude of the Sun, degrees [0, 360). */
  sunSiderealLongitude: number;
}

/** Accepted date inputs. */
export type KundliDateInput = string | Date | number;

/** Accepted time inputs. `null`/`undefined`/"" mean 00:00. */
export type KundliTimeInput = string | Date | number | null | undefined;

/* ---------------------------------------------------------------------------
 * Angle helpers
 * ------------------------------------------------------------------------- */

const DEG2RAD = Math.PI / 180;

/** Normalize an angle in degrees to [0, 360). */
export function normalizeDegrees(angle: number): number {
  if (!Number.isFinite(angle)) {
    throw new TypeError(`Angle must be a finite number, got ${angle}`);
  }
  const wrapped = angle % DEGREES_IN_CIRCLE;
  return wrapped < 0 ? wrapped + DEGREES_IN_CIRCLE : wrapped;
}

/** Normalize hours to [0, 24). */
export function normalizeHours(hours: number): number {
  if (!Number.isFinite(hours)) {
    throw new TypeError(`Hours must be a finite number, got ${hours}`);
  }
  const wrapped = hours % HOURS_PER_DAY;
  return wrapped < 0 ? wrapped + HOURS_PER_DAY : wrapped;
}

/* ---------------------------------------------------------------------------
 * Ayanamsa
 * ------------------------------------------------------------------------- */

/** Julian years (TT) elapsed since J2000.0 for an astronomy-engine time. */
function julianYearsSinceJ2000(time: Astronomy.AstroTime): number {
  return time.tt / JULIAN_YEAR_DAYS;
}

/**
 * Lahiri ayanamsa in degrees at the given instant.
 * @param time astronomy-engine time.
 */
export function lahiriAyanamsa(time: Astronomy.AstroTime): number {
  return (
    LAHIRI_AYANAMSA_J2000_DEG +
    LAHIRI_PRECESSION_DEG_PER_YEAR * julianYearsSinceJ2000(time)
  );
}

/* ---------------------------------------------------------------------------
 * Sign / nakshatra helpers
 * ------------------------------------------------------------------------- */

export interface SignInfo {
  sign: ZodiacSign;
  signIndex: number;
  degreeInSign: number;
}

/** Decompose a (sidereal) longitude into zodiac sign + degree in sign. */
export function getSign(longitude: number): SignInfo {
  const lon = normalizeDegrees(longitude);
  const signIndex = Math.floor(lon / DEGREES_PER_SIGN) % SIGN_COUNT;
  return {
    sign: ZODIAC_SIGNS[signIndex],
    signIndex,
    degreeInSign: lon - signIndex * DEGREES_PER_SIGN,
  };
}

/**
 * Compute nakshatra info for a sidereal ecliptic longitude.
 */
export function getNakshatra(siderealLongitude: number): NakshatraInfo {
  const lon = normalizeDegrees(siderealLongitude);
  const positionInNakshatra = lon / NAKSHATRA_SPAN_DEG; // [0, 27)
  const index = Math.min(
    NAKSHATRA_COUNT - 1,
    Math.floor(positionInNakshatra),
  );
  const degreesInNakshatra = lon - index * NAKSHATRA_SPAN_DEG;
  const pada = Math.min(4, Math.floor(degreesInNakshatra / PADA_SPAN_DEG) + 1);
  return {
    name: NAKSHATRAS[index],
    index,
    nakshatraIndex: index,
    pada,
    lord: NAKSHATRA_LORDS[index % NAKSHATRA_LORDS.length],
    longitude: lon,
    degreesInNakshatra,
    fractionInNakshatra: degreesInNakshatra / NAKSHATRA_SPAN_DEG,
    spanDeg: NAKSHATRA_SPAN_DEG,
    padaSpanDeg: PADA_SPAN_DEG,
  };
}

/* ---------------------------------------------------------------------------
 * Planetary positions
 * ------------------------------------------------------------------------- */

/** Bodies pulled directly from astronomy-engine (geocentric apparent). */
const ASTRONOMY_BODIES: ReadonlyArray<{
  name: SiderealPlanetName;
  body: Astronomy.Body;
}> = [
  { name: "Sun", body: Astronomy.Body.Sun },
  { name: "Moon", body: Astronomy.Body.Moon },
  { name: "Mercury", body: Astronomy.Body.Mercury },
  { name: "Venus", body: Astronomy.Body.Venus },
  { name: "Mars", body: Astronomy.Body.Mars },
  { name: "Jupiter", body: Astronomy.Body.Jupiter },
  { name: "Saturn", body: Astronomy.Body.Saturn },
  { name: "Uranus", body: Astronomy.Body.Uranus },
  { name: "Neptune", body: Astronomy.Body.Neptune },
  { name: "Pluto", body: Astronomy.Body.Pluto },
];

/** Apparent geocentric ecliptic-of-date position of a body. */
function apparentGeocentric(
  body: Astronomy.Body,
  time: Astronomy.AstroTime,
): { longitude: number; latitude: number } {
  // aberration = true: apparent direction, and GeoVector always corrects
  // for light travel time. Converted from EQJ to true ecliptic-of-date.
  const ecl = Astronomy.Ecliptic(Astronomy.GeoVector(body, time, true));
  return { longitude: normalizeDegrees(ecl.elon), latitude: ecl.elat };
}

/**
 * Mean longitude of the Moon's ascending node (Rahu), tropical ecliptic-of-date.
 * Meeus, Astronomical Algorithms, ch. 47 (mean node). T in Julian centuries TT.
 */
function meanLunarNodeTropical(time: Astronomy.AstroTime): number {
  const T = time.tt / JULIAN_CENTURY_DAYS;
  const T2 = T * T;
  const T3 = T2 * T;
  const T4 = T3 * T;
  return normalizeDegrees(
    125.0445479 -
      1934.1362891 * T +
      0.0020754 * T2 +
      T3 / 467441 -
      T4 / 60616000,
  );
}

function makeSiderealPlanet(
  name: SiderealPlanetName,
  tropicalLongitude: number,
  latitude: number,
  ayanamsa: number,
): SiderealPlanet {
  const siderealLongitude = normalizeDegrees(tropicalLongitude - ayanamsa);
  const sign = getSign(siderealLongitude);
  const nak = getNakshatra(siderealLongitude);
  return {
    name,
    longitude: siderealLongitude,
    siderealLongitude,
    tropicalLongitude: normalizeDegrees(tropicalLongitude),
    latitude,
    ayanamsa,
    sign: sign.sign,
    signIndex: sign.signIndex,
    degreeInSign: sign.degreeInSign,
    nakshatra: nak.name,
    nakshatraIndex: nak.index,
    pada: nak.pada,
  };
}

/* ---------------------------------------------------------------------------
 * Ascendant (Lagna) from Local Sidereal Time
 * ------------------------------------------------------------------------- */

/**
 * Ascendant ecliptic-of-date longitude (tropical).
 *
 * Standard spherical-astronomy formula. With
 *   theta = local apparent sidereal time (RAMC) in degrees,
 *   eps   = true obliquity of the ecliptic,
 *   phi   = geographic latitude,
 *
 *   lambda_asc = atan2( -cos(theta),
 *                        sin(eps)*tan(phi) + cos(eps)*sin(theta) )
 *
 * normalized to [0, 360). Verified against a numerical search for the ecliptic
 * point with altitude 0 rising on the eastern horizon (astronomy-engine
 * Horizon). Latitude is clamped just inside the poles to keep tan(phi) finite.
 */
export function ascendantTropical(
  lstDegrees: number,
  latitudeDeg: number,
  obliquityDeg: number,
): number {
  const theta = normalizeDegrees(lstDegrees) * DEG2RAD;
  // Clamp to just inside the poles; at exactly ±90° tan(phi) is singular and
  // the ascendant is degenerate.
  const phi =
    Math.max(-89.999999, Math.min(89.999999, latitudeDeg)) * DEG2RAD;
  const eps = obliquityDeg * DEG2RAD;
  const y = -Math.cos(theta);
  const x = Math.sin(eps) * Math.tan(phi) + Math.cos(eps) * Math.sin(theta);
  return normalizeDegrees(Math.atan2(y, x) / DEG2RAD);
}

/* ---------------------------------------------------------------------------
 * Date / time parsing
 * ------------------------------------------------------------------------- */

const DATE_RE = /(\d{4})[-/](\d{1,2})[-/](\d{1,2})/;
const TIME_RE =
  /^\s*(\d{1,2}):(\d{2})(?::(\d{2})(?:[.,](\d{1,9}))?)?\s*(Z|[+-]\d{2}(?::?\d{2})?)?\s*$/i;
const OFFSET_RE = /(Z|[+-]\d{2}(?::?\d{2})?)\s*$/i;

/** Parse a UTC offset token like "Z", "+05:30", "-0700", "+05". */
function parseOffsetToken(token: string): number {
  if (token === "Z" || token === "z") return 0;
  const sign = token[0] === "-" ? -1 : 1;
  const body = token.slice(1).replace(":", "");
  const hh = parseInt(body.slice(0, 2), 10) || 0;
  const mm = body.length > 2 ? parseInt(body.slice(2, 4), 10) || 0 : 0;
  return sign * (hh * 60 + mm);
}

/** Extract embedded UTC offset from a string, if any. */
function extractOffsetMinutes(s: string): number | null {
  const m = s.match(OFFSET_RE);
  if (!m) return null;
  return parseOffsetToken(m[1]);
}

interface CalendarParts {
  year: number;
  month: number; // 1-12
  day: number; // 1-31
  embeddedOffsetMinutes: number | null;
  /** Time-of-day embedded in a datetime string, if any. */
  embeddedTime: string | null;
}

function parseDatePart(date: KundliDateInput): CalendarParts {
  if (date instanceof Date) {
    if (Number.isNaN(date.getTime())) {
      throw new TypeError("Invalid Date passed as `date`.");
    }
    return {
      year: date.getUTCFullYear(),
      month: date.getUTCMonth() + 1,
      day: date.getUTCDate(),
      embeddedOffsetMinutes: null,
      embeddedTime:
        date.getUTCHours() ||
        date.getUTCMinutes() ||
        date.getUTCSeconds() ||
        date.getUTCMilliseconds()
          ? `${pad2(date.getUTCHours())}:${pad2(date.getUTCMinutes())}:${pad2(
              date.getUTCSeconds(),
            )}.${String(date.getUTCMilliseconds()).padStart(3, "0")}`
          : null,
    };
  }

  if (typeof date === "number") {
    if (!Number.isFinite(date)) {
      throw new TypeError(`Invalid numeric \`date\`: ${date}`);
    }
    const d = new Date(date); // Unix epoch milliseconds
    return {
      year: d.getUTCFullYear(),
      month: d.getUTCMonth() + 1,
      day: d.getUTCDate(),
      embeddedOffsetMinutes: null,
      embeddedTime: `${pad2(d.getUTCHours())}:${pad2(d.getUTCMinutes())}:${pad2(
        d.getUTCSeconds(),
      )}.${String(d.getUTCMilliseconds()).padStart(3, "0")}`,
    };
  }

  if (typeof date === "string") {
    const s = date.trim();
    const m = s.match(DATE_RE);
    if (!m) {
      throw new TypeError(
        `Could not parse \`date\` "${date}". Expected "YYYY-MM-DD" (optionally with a time).`,
      );
    }
    const year = parseInt(m[1], 10);
    const month = parseInt(m[2], 10);
    const day = parseInt(m[3], 10);
    // Portion after the date match may contain a time-of-day + offset.
    const rest = s.slice((m.index ?? 0) + m[0].length).trim();
    let embeddedTime: string | null = null;
    // Only look for a UTC offset in the portion after the date — never match
    // the `-MM-DD` tail of the calendar date itself (e.g. "1990-05-15").
    const embeddedOffsetMinutes: number | null = rest ? extractOffsetMinutes(rest) : null;
    if (rest) {
      const restNoOffset = rest.replace(OFFSET_RE, "").trim();
      // rest begins with 'T' or space separator
      const timePart = restNoOffset.replace(/^[T\s]+/, "").trim();
      if (timePart) embeddedTime = timePart;
    }
    return { year, month, day, embeddedOffsetMinutes, embeddedTime };
  }

  throw new TypeError(`Unsupported \`date\` type: ${typeof date}`);
}

interface TimeParts {
  hour: number;
  minute: number;
  second: number;
  ms: number;
  offsetMinutes: number | null;
}

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

/** Parse time-of-day. Returns null for null/undefined/empty. */
function parseTimePart(time: KundliTimeInput): TimeParts | null {
  if (time === null || time === undefined) return null;

  if (time instanceof Date) {
    if (Number.isNaN(time.getTime())) {
      throw new TypeError("Invalid Date passed as `time`.");
    }
    return {
      hour: time.getUTCHours(),
      minute: time.getUTCMinutes(),
      second: time.getUTCSeconds(),
      ms: time.getUTCMilliseconds(),
      offsetMinutes: null,
    };
  }

  if (typeof time === "number") {
    if (!Number.isFinite(time)) {
      throw new TypeError(`Invalid numeric \`time\`: ${time}`);
    }
    // Hours of day (UTC); fractional hours allowed. Values >= 24 wrap.
    const totalHours = ((time % 24) + 24) % 24;
    let hour = Math.floor(totalHours);
    const minuteFloat = (totalHours - hour) * 60;
    let minute = Math.floor(minuteFloat);
    const secondFloat = (minuteFloat - minute) * 60;
    let second = Math.floor(secondFloat);
    let ms = Math.round((secondFloat - second) * 1000);
    if (ms === 1000) {
      ms = 0;
      second += 1;
    }
    if (second === 60) {
      second = 0;
      minute += 1;
    }
    if (minute === 60) {
      minute = 0;
      hour += 1;
    }
    hour = hour % 24;
    return { hour, minute, second, ms, offsetMinutes: null };
  }

  if (typeof time === "string") {
    const s = time.trim();
    if (s === "") return null;
    // Allow a leading "T" or space, e.g. "T08:30".
    const core = s.replace(/^[T\s]+/, "");
    const m = core.match(TIME_RE);
    if (!m) {
      throw new TypeError(
        `Could not parse \`time\` "${time}". Expected "HH:mm" or "HH:mm:ss" (optional offset like +05:30 or Z).`,
      );
    }
    const hour = parseInt(m[1], 10);
    const minute = parseInt(m[2], 10);
    const second = m[3] ? parseInt(m[3], 10) : 0;
    const ms = m[4] ? parseInt(m[4].slice(0, 3).padEnd(3, "0"), 10) : 0;
    if (hour > 23 || minute > 59 || second > 59) {
      throw new RangeError(`\`time\` out of range: "${time}".`);
    }
    const offsetMinutes = m[5] ? parseOffsetToken(m[5]) : null;
    return { hour, minute, second, ms, offsetMinutes };
  }

  throw new TypeError(`Unsupported \`time\` type: ${typeof time}`);
}

/**
 * Combine date + time into a UTC instant.
 *
 * Precedence for UTC offset: explicit offset on `time` > offset embedded in
 * `date` > UTC (+00:00).
 */
export function parseKundliInstant(
  date: KundliDateInput,
  time: KundliTimeInput,
): Date {
  const cal = parseDatePart(date);

  if (cal.month < 1 || cal.month > 12) {
    throw new RangeError(`Month out of range in \`date\`: ${cal.month}`);
  }
  if (cal.day < 1 || cal.day > 31) {
    throw new RangeError(`Day out of range in \`date\`: ${cal.day}`);
  }

  // `time` param takes precedence; otherwise fall back to time embedded in
  // `date`, otherwise midnight.
  let timeParts: TimeParts | null;
  if (time === null || time === undefined || time === "") {
    timeParts = cal.embeddedTime ? parseTimePart(cal.embeddedTime) : null;
  } else {
    timeParts = parseTimePart(time);
  }

  const hour = timeParts?.hour ?? 0;
  const minute = timeParts?.minute ?? 0;
  const second = timeParts?.second ?? 0;
  const ms = timeParts?.ms ?? 0;

  const offsetMinutes =
    timeParts?.offsetMinutes ?? cal.embeddedOffsetMinutes ?? 0;

  const utcMs =
    Date.UTC(cal.year, cal.month - 1, cal.day, hour, minute, second, ms) -
    offsetMinutes * 60_000;

  const result = new Date(utcMs);
  if (Number.isNaN(result.getTime())) {
    throw new RangeError(`Invalid calendar date/time.`);
  }
  return result;
}

/* ---------------------------------------------------------------------------
 * calculateKundli
 * ------------------------------------------------------------------------- */

/**
 * Compute a Vedic kundli (natal chart) skeleton.
 *
 * @param date  Calendar date. "YYYY-MM-DD" (or Date / epoch-ms / ISO datetime).
 *              Interpreted in UTC unless an offset is embedded. Required.
 * @param time  Time of day. "HH:mm" or "HH:mm:ss" (optional UTC offset like
 *              "+05:30"/"Z"), or hours-of-day number, or Date. `null`/"" =
 *              00:00. Interpreted in UTC unless an offset is embedded.
 * @param lat   Observer geographic latitude, degrees north (+) [-90, 90].
 * @param lon   Observer geographic longitude, degrees east (+) (e.g. -74.006
 *              for New York). Used for Local Sidereal Time; not a timezone.
 * @returns     Kundli with sidereal planets (Lahiri), ascendant (LST) and
 *              Moon nakshatra.
 */
export function calculateKundli(
  date: KundliDateInput,
  time: KundliTimeInput,
  lat: number,
  lon: number,
): Kundli {
  /* ---- validate location ---- */
  if (typeof lat !== "number" || !Number.isFinite(lat)) {
    throw new TypeError(`\`lat\` must be a finite number, got ${lat}`);
  }
  if (typeof lon !== "number" || !Number.isFinite(lon)) {
    throw new TypeError(`\`lon\` must be a finite number, got ${lon}`);
  }
  if (lat < -90 || lat > 90) {
    throw new RangeError(`\`lat\` must be within [-90, 90], got ${lat}`);
  }
  /* ---- instant ---- */
  const instant = parseKundliInstant(date, time);
  const astroTime = Astronomy.MakeTime(instant);

  /* ---- sidereal time ---- */
  const gast = normalizeHours(Astronomy.SiderealTime(astroTime)); // hours, Greenwich apparent
  // `lon / 15` hours east; normalizeHours wraps any longitude range.
  const lst = normalizeHours(gast + lon / 15); // hours, local apparent
  const lstDegrees = normalizeDegrees(lst * 15); // RAMC
  const obliquity = Astronomy.e_tilt(astroTime).tobl; // true obliquity, deg

  /* ---- ayanamsa ---- */
  const ayanamsaValue = lahiriAyanamsa(astroTime);

  /* ---- sidereal planets ---- */
  const planets: SiderealPlanet[] = [];

  for (const { name, body } of ASTRONOMY_BODIES) {
    const { longitude, latitude } = apparentGeocentric(body, astroTime);
    planets.push(makeSiderealPlanet(name, longitude, latitude, ayanamsaValue));
  }

  // Rahu (mean ascending lunar node) & Ketu (opposite). Vedic kundli grahas.
  const rahuTropical = meanLunarNodeTropical(astroTime);
  planets.push(makeSiderealPlanet("Rahu", rahuTropical, 0, ayanamsaValue));
  planets.push(
    makeSiderealPlanet("Ketu", normalizeDegrees(rahuTropical + 180), 0, ayanamsaValue),
  );

  const siderealPlanets = {} as Record<SiderealPlanetName, SiderealPlanet>;
  for (const p of planets) siderealPlanets[p.name] = p;

  /* ---- ascendant (lagna) from LST ---- */
  const ascTropical = ascendantTropical(lstDegrees, lat, obliquity);
  const ascSidereal = normalizeDegrees(ascTropical - ayanamsaValue);
  const ascSign = getSign(ascSidereal);
  const ascendant: Ascendant = {
    siderealLongitude: ascSidereal,
    longitude: ascSidereal,
    tropicalLongitude: ascTropical,
    latitude: 0,
    sign: ascSign.sign,
    signIndex: ascSign.signIndex,
    degreeInSign: ascSign.degreeInSign,
    ramc: lstDegrees,
  };

  /* ---- moon nakshatra ---- */
  const moonSidereal = siderealPlanets.Moon.siderealLongitude;
  const moonNakshatra = getNakshatra(moonSidereal);

  return {
    date: instant.toISOString(),
    timestamp: instant.getTime(),
    timeSystem: "UTC",
    latitude: lat,
    longitude: lon,
    ayanamsa: {
      name: AYANAMSA_NAME,
      value: ayanamsaValue,
      degrees: ayanamsaValue,
      atJ2000: LAHIRI_AYANAMSA_J2000_DEG,
      precessionArcsecPerYear: LAHIRI_PRECESSION_ARCSEC_PER_YEAR,
    },
    lst,
    lstDegrees,
    gast,
    obliquity,
    siderealPlanets,
    planets,
    ascendant,
    ascendantLongitude: ascSidereal,
    moonNakshatra,
    moonNakshatraName: moonNakshatra.name,
    nakshatra: moonNakshatra,
    moonSiderealLongitude: moonSidereal,
    sunSiderealLongitude: siderealPlanets.Sun.siderealLongitude,
  };
}
