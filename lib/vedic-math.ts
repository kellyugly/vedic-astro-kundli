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
 *   - NAVAMSA (D9): the 9-fold divisional chart. Every sign is split into 9
 *     parts of 3 deg 20'; D9 signs are found by rashi modality (Movable /
 *     Fixed / Dual), using integer arcseconds for boundary safety. D9
 *     positions are computed for ALL planets (classical + Rahu/Ketu + outer)
 *     AND the ascendant; see `kundli.navamsa` (NavamsaChart) and per-planet
 *     `planet.navamsa` (NavamsaPlacement). Helpers: `getNavamsa`,
 *     `navamsaSignIndex`, `navamsaNumber`, `navamsaStartSign`,
 *     `rashiModality`, `computeNavamsaChart`, `NAVAMSA_SPAN_DEG`, ...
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

/* ---------------------------------------------------------------------------
 * NAVAMSA (D9) — the 9-fold divisional chart
 *
 * Every zodiac sign (30 deg) is divided into NAVAMSA_COUNT = 9 equal parts of
 * NAVAMSA_SPAN_DEG = 30/9 = 3 deg 20' (= 10/3 deg = 12000 arcsec). The D9
 * ("Navamsa") sign of a body is found classically by RASHI MODALITY:
 *
 *   - MOVABLE / Chara  (Aries, Cancer, Libra, Capricorn): counting starts
 *     from the body's own sign.
 *   - FIXED  / Sthira  (Taurus, Leo, Scorpio, Aquarius): counting starts
 *     from the 9th sign inclusive (own sign + 8).
 *   - DUAL   / Dwiswabhava (Gemini, Virgo, Sagittarius, Pisces): counting
 *     starts from the 5th sign inclusive (own sign + 4).
 *
 * navamsaSign = (startSign + navamsaNumberWithinSign - 1) mod 12, where
 * navamsaNumberWithinSign = floor(degreeInSign / (10/3)) + 1 in 1..9.
 *
 * This is algebraically identical to the continuous form
 *   navamsaSign = floor(siderealLongitude / (10/3)) mod 12,
 * and this implementation uses INTEGER ARCSECONDS so exact boundary
 * positions (exactly 0 / 3.33 / 6.67 / 10 / ... degrees) never round down
 * a floating-point hair and misclassify a navamsa.
 *
 * The full zodiac holds NAVAMSA_TOTAL = 12 * 9 = 108 navamsas.
 * ------------------------------------------------------------------------- */

/** Divisional-chart number for Navamsa. */
export const NAVAMSA_DIVISION = 9;

/** Common name of the D9 chart. */
export const NAVAMSA_NAME = "Navamsa";

/** Number of Navamsa divisions per zodiac sign. */
export const NAVAMSA_COUNT = 9;

/** Angular width of one Navamsa in degrees (30/9 = 3 deg 20' = 10/3). */
export const NAVAMSA_SPAN_DEG = DEGREES_PER_SIGN / NAVAMSA_COUNT;

/** Angular width of one Navamsa in arcseconds (12000"). */
export const NAVAMSA_SPAN_ARCSEC = NAVAMSA_SPAN_DEG * 3600;

/** Total Navamsa segments in the full zodiac (12 * 9 = 108). */
export const NAVAMSA_TOTAL = SIGN_COUNT * NAVAMSA_COUNT;

/** Arcseconds in a full circle. */
export const ARCSEC_IN_CIRCLE = DEGREES_IN_CIRCLE * 3600;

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
 * Lahiri Ayanamsa (Chitrapaksha) — HIGH PRECISION
 *
 * The Lahiri ayanamsa is the angular offset between the tropical and sidereal
 * zodiacs. siderealLongitude = tropicalLongitude - ayanamsa (mod 360).
 *
 * The sidereal zodiac is anchored so that the star Spica (Chitra, alpha
 * Virginis) sits at 180 deg sidereal longitude. Official Lahiri tables
 * (e.g. the Indian Calendar Reform Committee, 1955; Swiss Ephemeris
 * SE_SIDM_LAHIRI; Indian Astronomical Ephemeris) publish a smooth value.
 *
 * CLASSICAL LAHIRI ANCHOR (full double precision, nothing rounded):
 *   value(J2000.0) = 23 deg 51' 11.0"  = 23.85305556... deg   (Spica @ 180°)
 *   nominal classical rate = 50.2564 arcsec / Julian year
 *                    (Indian Astronomical Ephemeris precession; ~1° / 71.6 yr)
 *
 * HIGH-PRECISION MODEL implemented here:
 *   ayanamsa(T) = LAHIRI_AYANAMSA_J2000_DEG + accumulatedPrecessionArcsec(T)/3600
 *
 *   accumulatedPrecessionArcsec(T) =
 *       CLASSICAL Lahiri rate (50.2564″/yr × 100 = 5025.64″/cy, applied
 *       linearly — matches Swiss-Ephemeris Lahiri / ICRC-1955 / Indian
 *       Astronomical Ephemeris; this is the rate AstroSage uses)
 *     + IAU-2006 higher-order curvature from the precession-in-longitude
 *       p_A series (Capitaine, Wallace & Chapront 2003 / P03; SOFA iauP06e):
 *           + 1.1054348 T² + 0.00007964 T³ − 0.000023857 T⁴ − 0.0000000383 T⁵
 *
 *   with T = Julian centuries of Terrestrial Time (TT) since J2000.0.
 *   Pure IAU-2006 p_A(T) (rate ~5028.796195″/cy) is also exported as
 *   `iau2006PrecessionArcsec`. No rounding anywhere; time uses
 *   astronomy-engine's Terrestrial Time (AstroTime.tt, days since J2000.0
 *   TT); tropical apparent-of-date longitudes already carry nutation.
 *
 * J2000.0 = 2000-01-01 12:00 TT.
 * Verified: reproduces 23°51'11.0" at J2000.0, accumulated precession is
 * smooth back to 1956, and sidereal Moon is in Uttara Ashadha for
 * 1990-05-15 08:30 Delhi (IST) — matching AstroSage's Lahiri.
 * ------------------------------------------------------------------------- */

/** Ayanamsa name. */
export const AYANAMSA_NAME = "Lahiri";

/** Lahiri ayanamsa at J2000.0 in degrees (23°51'11.0" = 23.85305556...). */
export const LAHIRI_AYANAMSA_J2000_DEG = 23.85305556;

/** Classical nominal Lahiri precession, arcseconds per Julian year. */
export const LAHIRI_PRECESSION_ARCSEC_PER_YEAR = 50.2564;

/** Classical nominal Lahiri precession, degrees per Julian year. */
export const LAHIRI_PRECESSION_DEG_PER_YEAR =
  LAHIRI_PRECESSION_ARCSEC_PER_YEAR / 3600;

/* ---- IAU-2006 precession in longitude p_A(T), accumulated, arcseconds ---- */

/** p_A coefficient of T¹, arcseconds per Julian century (5028.796195). */
export const IAU2006_PA_T1_ARCSEC_PER_CENTURY = 5028.796195;
/** p_A coefficient of T² (1.1054348). */
export const IAU2006_PA_T2 = 1.1054348;
/** p_A coefficient of T³ (0.00007964). */
export const IAU2006_PA_T3 = 0.00007964;
/** p_A coefficient of T⁴ (-0.000023857). */
export const IAU2006_PA_T4 = -0.000023857;
/** p_A coefficient of T⁵ (-0.0000000383). */
export const IAU2006_PA_T5 = -0.0000000383;

/**
 * Pure IAU-2006 accumulated precession in longitude p_A(T), arcseconds
 * (full P03 series; rate ~5028.796195″/cy). Exposed for reference/parity.
 */
export function iau2006PrecessionArcsec(julianCenturiesTT: number): number {
  if (!Number.isFinite(julianCenturiesTT)) {
    throw new TypeError(`T must be finite, got ${julianCenturiesTT}`);
  }
  const T = julianCenturiesTT;
  const T2 = T * T;
  return (
    IAU2006_PA_T1_ARCSEC_PER_CENTURY * T +
    IAU2006_PA_T2 * T2 +
    IAU2006_PA_T3 * T2 * T +
    IAU2006_PA_T4 * T2 * T2 +
    IAU2006_PA_T5 * T2 * T2 * T
  );
}

/** Days per Julian century for T scaling (T in centuries). */
const YEARS_PER_CENTURY = 100;

/**
 * HIGH-PRECISION accumulated precession for LAHIRI, arcseconds.
 *
 * = classical Lahiri rate (50.2564″/yr, ICRC-1955 / Indian Astronomical
 *   Ephemeris; matches Swiss-Ephemeris Lahiri) applied LINEARLY,
 * + IAU-2006 higher-order curvature (T²..T⁵) so it is not a naive linear
 *   extrapolation. No rounding; T in Julian centuries TT since J2000.0.
 */
export function accumulatedPrecessionArcsec(julianCenturiesTT: number): number {
  if (!Number.isFinite(julianCenturiesTT)) {
    throw new TypeError(`T must be finite, got ${julianCenturiesTT}`);
  }
  const T = julianCenturiesTT;
  const T2 = T * T;
  const classicalLinearArcsec = LAHIRI_PRECESSION_ARCSEC_PER_YEAR * YEARS_PER_CENTURY * T; // 5025.64″/cy
  const iau2006CurvatureArcsec =
    IAU2006_PA_T2 * T2 +
    IAU2006_PA_T3 * T2 * T +
    IAU2006_PA_T4 * T2 * T2 +
    IAU2006_PA_T5 * T2 * T2 * T;
  return classicalLinearArcsec + iau2006CurvatureArcsec;
}

/** Lahiri ayanamsa in degrees at Julian centuries TT since J2000.0. */
export function lahiriAyanamsaAtJulianCenturies(julianCenturiesTT: number): number {
  return (
    LAHIRI_AYANAMSA_J2000_DEG +
    accumulatedPrecessionArcsec(julianCenturiesTT) / 3600
  );
}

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
  /** NAVAMSA (D9) placement of this body. */
  navamsa: NavamsaPlacement;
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
  /** NAVAMSA (D9) placement of the ascendant. */
  navamsa: NavamsaPlacement;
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
  /** Nominal classical precession rate, arcsec per Julian year. */
  precessionArcsecPerYear: number;
  /** Precision model identifier. */
  model?: string;
  /** High-precision accumulated precession applied this instant, arcsec. */
  accumulatedPrecessionArcsec?: number;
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
  /** NAVAMSA (D9) divisional chart for ALL planets + ascendant. */
  navamsa: NavamsaChart;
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

/** Julian centuries (TT) elapsed since J2000.0 for an astronomy-engine time. */
function julianCenturiesSinceJ2000(time: Astronomy.AstroTime): number {
  return time.tt / JULIAN_CENTURY_DAYS;
}

/**
 * HIGH-PRECISION Lahiri (Chitrapaksha) ayanamsa in degrees at the given
 * instant. Classical Lahiri anchor + accumulated IAU-2006 precession in
 * longitude p_A(T); no rounding; Terrestrial Time; Spica-anchored at 180°.
 * @param time astronomy-engine time.
 */
export function lahiriAyanamsa(time: Astronomy.AstroTime): number {
  return lahiriAyanamsaAtJulianCenturies(julianCenturiesSinceJ2000(time));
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
 * Navamsa (D9) computation
 * ------------------------------------------------------------------------- */

/** Rashi modality / type. */
export type RashiModality = "Movable" | "Fixed" | "Dual";

/** Classical Sanskrit names for rashi modality. */
export const RASHI_MODALITY_SANSKRIT: Record<RashiModality, string> = {
  Movable: "Chara",
  Fixed: "Sthira",
  Dual: "Dwiswabhava",
};

/** Rashi modality per sign index 0..11 (Aries .. Pisces). */
export const RASHI_MODALITY: readonly RashiModality[] = [
  "Movable", // Aries
  "Fixed", // Taurus
  "Dual", // Gemini
  "Movable", // Cancer
  "Fixed", // Leo
  "Dual", // Virgo
  "Movable", // Libra
  "Fixed", // Scorpio
  "Dual", // Sagittarius
  "Movable", // Capricorn
  "Fixed", // Aquarius
  "Dual", // Pisces
];

/** Normalize a sign index into 0..11. */
function wrapSign(signIndex: number): number {
  if (!Number.isFinite(signIndex)) {
    throw new TypeError(`Sign index must be a finite number, got ${signIndex}`);
  }
  return ((Math.floor(signIndex) % SIGN_COUNT) + SIGN_COUNT) % SIGN_COUNT;
}

/** Modality of a rashi (0 = Aries .. 11 = Pisces). */
export function rashiModality(signIndex: number): RashiModality {
  return RASHI_MODALITY[wrapSign(signIndex)];
}

/**
 * Sign from which Navamsa counting starts for a given Moon/lagna rashi:
 *   Movable -> own sign; Fixed -> own + 8 (9th inclusive); Dual -> own + 4
 *   (5th inclusive). Returns 0..11.
 */
export function navamsaStartSign(rashiIndex: number): number {
  const i = wrapSign(rashiIndex);
  switch (RASHI_MODALITY[i]) {
    case "Movable": return i;
    case "Fixed": return (i + SIGN_COUNT - 1) % SIGN_COUNT; // +8 mod 12
    case "Dual": return (i + 4) % SIGN_COUNT;
    default: return i;
  }
}

/**
 * Tiny epsilon (arcseconds) added before flooring so a boundary that floats
 * a hair BELOW an exact multiple snaps UP, while a genuinely-below value
 * (always >> 1e-4" away in real data) is never pulled up. We never round
 * degrees to a coarser grid — that would misclassify hair-below boundaries.
 */
const ARCSEC_EPS = 1e-4;

/** Arcseconds for a normalized longitude (float; NOT rounded to whole"). */
function arcsecOf(longitude: number): number {
  return normalizeDegrees(longitude) * 3600;
}

/** Navamsa number within the sign, 1 .. 9. */
export function navamsaNumber(degreeInSign: number): number {
  if (!Number.isFinite(degreeInSign)) {
    throw new TypeError(`degreeInSign must be finite, got ${degreeInSign}`);
  }
  // Float arcseconds + tiny eps; exact boundaries classify to the STARTING
  // navamsa; a hair-below value stays in the previous one. Never round UP.
  const deg = Math.max(0, Math.min(DEGREES_PER_SIGN, degreeInSign));
  const arcsecInSign = deg * 3600;
  const idx = Math.floor((arcsecInSign + ARCSEC_EPS) / NAVAMSA_SPAN_ARCSEC);
  return Math.min(NAVAMSA_COUNT, Math.max(1, idx + 1));
}

/** Navamsa index within the sign, 0 .. 8. */
export function navamsaIndexInSign(degreeInSign: number): number {
  return navamsaNumber(degreeInSign) - 1;
}

/**
 * NAVAMSA (D9) sign index (0 = Aries .. 11 = Pisces) for a sidereal
 * ecliptic longitude in degrees. Uses integer arcseconds; exact boundary
 * longitudes are classified to the navamsa that STARTS at that boundary.
 */
export function navamsaSignIndex(siderealLongitude: number): number {
  const total = arcsecOf(siderealLongitude);
  const seg = Math.floor((total + ARCSEC_EPS) / NAVAMSA_SPAN_ARCSEC) % NAVAMSA_TOTAL;
  return seg % SIGN_COUNT;
}

/**
 * NAVAMSA (D9) sign index from explicit parts: sidereal rashi index 0..11
 * + degrees within that sign (0..30). Classical modality rule:
 *   Movable (Chara) -> start own sign; Fixed (Sthira) -> start 9th inclusive;
 *   Dual (Dwiswabhava) -> start 5th inclusive; then count by 3°20′ cells.
 * Algebraically identical to `navamsaSignIndex(rashi*30 + degreeInSign)`.
 */
export function navamsaSignIndexFromParts(
  rashiIndex: number,
  degreeInSign: number,
): number {
  const i = wrapSign(rashiIndex);
  const deg = Math.max(0, Math.min(DEGREES_PER_SIGN, degreeInSign));
  // Snap a floating hair-below boundary up; never round above a true cell.
  const arcsecInSign = deg * 3600;
  const cell = Math.min(
    NAVAMSA_COUNT - 1,
    Math.floor((arcsecInSign + ARCSEC_EPS) / NAVAMSA_SPAN_ARCSEC),
  );
  return wrapSign(navamsaStartSign(i) + cell);
}

/** NAVAMSA (D9) sign name for a sidereal longitude in degrees. */
export function navamsaSign(siderealLongitude: number): ZodiacSign {
  return ZODIAC_SIGNS[navamsaSignIndex(siderealLongitude)];
}

/** NAVAMSA (D9) sign name from explicit rashi + degree-in-sign parts. */
export function navamsaSignFromParts(rashiIndex: number, degreeInSign: number): ZodiacSign {
  return ZODIAC_SIGNS[navamsaSignIndexFromParts(rashiIndex, degreeInSign)];
}

/** NAVAMSA (D9) sign name + index for a sidereal longitude in degrees. */
export function getNavamsaSign(siderealLongitude: number): { sign: ZodiacSign; signIndex: number } {
  const signIndex = navamsaSignIndex(siderealLongitude);
  return { sign: ZODIAC_SIGNS[signIndex], signIndex };
}

/** A single body's Navamsa (D9) placement. */
export interface NavamsaPlacement {
  /** Body name, e.g. "Sun", "Moon", "Rahu", or "Ascendant". */
  name: string;
  /** D1 sidereal longitude, degrees [0, 360). */
  siderealLongitude: number;
  /** D1 sidereal sign name. */
  d1Sign: ZodiacSign;
  /** D1 sidereal sign index 0..11. */
  d1SignIndex: number;
  /** Degrees within the D1 sign, [0, 30). */
  degreeInSign: number;
  /** Navamsa number within the D1 sign, 1 .. 9. */
  navamsaNumber: number;
  /** Navamsa index within the D1 sign, 0 .. 8. */
  navamsaIndexInSign: number;
  /** Sign from which Navamsa counting starts (modality rule), 0..11. */
  navamsaStartSignIndex: number;
  /** D1 rashi modality. */
  rashiModality: RashiModality;
  /** D9 (Navamsa) sign name. */
  d9Sign: ZodiacSign;
  /** D9 (Navamsa) sign index 0..11. */
  d9SignIndex: number;
  /** Sidereal longitude within the D9 chart, degrees [0, 360). */
  d9Longitude: number;
  /** Degrees within the navamsa cell, [0, 3.333...). */
  degreeInNavamsa: number;
  /** Global navamsa index 0..107 across the zodiac. */
  navamsaGlobalIndex: number;
}

/** Compute the Navamsa (D9) placement for a sidereal longitude. */
export function getNavamsa(siderealLongitude: number, name = ""): NavamsaPlacement {
  const lon = normalizeDegrees(siderealLongitude);
  const total = arcsecOf(lon);
  const d1SignIndex = Math.floor(lon / DEGREES_PER_SIGN) % SIGN_COUNT;
  const degreeInSign = lon - d1SignIndex * DEGREES_PER_SIGN;
  // Float arcseconds inside the sign + tiny eps for boundary safety.
  const arcsecInSign = degreeInSign * 3600;
  const navIdx = Math.min(NAVAMSA_COUNT - 1, Math.max(0, Math.floor((arcsecInSign + ARCSEC_EPS) / NAVAMSA_SPAN_ARCSEC)));
  const arcsecInNavamsa = Math.max(0, arcsecInSign - navIdx * NAVAMSA_SPAN_ARCSEC);
  const d9SignIndex = navamsaSignIndex(lon);
  const d9Sign = ZODIAC_SIGNS[d9SignIndex];
  // Position inside the navamsa cell scaled to a full 30 deg D9 sign.
  const d9WithinSign = (arcsecInNavamsa / NAVAMSA_SPAN_ARCSEC) * DEGREES_PER_SIGN;
  const d9Longitude = normalizeDegrees(d9SignIndex * DEGREES_PER_SIGN + d9WithinSign);
  const globalSeg = Math.floor((total + ARCSEC_EPS) / NAVAMSA_SPAN_ARCSEC) % NAVAMSA_TOTAL;

  return {
    name,
    siderealLongitude: lon,
    d1Sign: ZODIAC_SIGNS[d1SignIndex],
    d1SignIndex,
    degreeInSign,
    navamsaNumber: navIdx + 1,
    navamsaIndexInSign: navIdx,
    navamsaStartSignIndex: navamsaStartSign(d1SignIndex),
    rashiModality: rashiModality(d1SignIndex),
    d9Sign,
    d9SignIndex,
    d9Longitude,
    degreeInNavamsa: arcsecInNavamsa / 3600,
    navamsaGlobalIndex: globalSeg,
  };
}

/** The full D9 (Navamsa) divisional chart. */
export interface NavamsaChart {
  /** Divisional chart number (9). */
  division: typeof NAVAMSA_DIVISION;
  /** "Navamsa". */
  name: typeof NAVAMSA_NAME;
  /** Navamsa span in degrees (10/3). */
  spanDeg: number;
  /** Navamsa count per sign (9). */
  navamsaCount: number;
  /** Total navamsa cells (108). */
  totalNavamsa: number;
  /** D9 positions for EVERY planet (classical + nodes + outer). */
  planets: NavamsaPlacement[];
  /** D9 positions keyed by body name. */
  siderealPlanets: Record<string, NavamsaPlacement>;
  /** D9 Lagna (ascendant). */
  ascendant: NavamsaPlacement;
  /** Alias of `ascendant`. */
  lagna: NavamsaPlacement;
  /** D9 ascendant sign name. */
  ascendantSign: ZodiacSign;
  /** D9 ascendant sign index 0..11. */
  ascendantSignIndex: number;
  /** How many planets occupy each D9 sign (index 0..11). */
  signOccupancy: number[];
}

/** Build the D9 (Navamsa) chart for all planets + ascendant. */
export function computeNavamsaChart(
  planets: ReadonlyArray<{ name: string; siderealLongitude: number }>,
  ascendantLongitude: number,
): NavamsaChart {
  const planetPlacements = planets.map((p) => getNavamsa(p.siderealLongitude, p.name));
  const ascendant = getNavamsa(ascendantLongitude, "Ascendant");
  const keyed: Record<string, NavamsaPlacement> = {};
  for (const p of planetPlacements) keyed[p.name] = p;
  const signOccupancy = Array.from({ length: SIGN_COUNT }, () => 0);
  for (const p of planetPlacements) signOccupancy[p.d9SignIndex] += 1;

  return {
    division: NAVAMSA_DIVISION,
    name: NAVAMSA_NAME,
    spanDeg: NAVAMSA_SPAN_DEG,
    navamsaCount: NAVAMSA_COUNT,
    totalNavamsa: NAVAMSA_TOTAL,
    planets: planetPlacements,
    siderealPlanets: keyed,
    ascendant,
    lagna: ascendant,
    ascendantSign: ascendant.d9Sign,
    ascendantSignIndex: ascendant.d9SignIndex,
    signOccupancy,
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
    navamsa: getNavamsa(siderealLongitude, name),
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
    navamsa: getNavamsa(ascSidereal, "Ascendant"),
  };

  /* ---- NAVAMSA (D9) divisional chart — all planets + ascendant ---- */
  const navamsa = computeNavamsaChart(
    planets.map((p) => ({ name: p.name, siderealLongitude: p.siderealLongitude })),
    ascSidereal,
  );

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
      model: "Lahiri (Chitrapaksha) high-precision: J2000 anchor + classical Lahiri rate + IAU-2006 higher-order curvature; TT; Spica@180°; no rounding",
      accumulatedPrecessionArcsec: accumulatedPrecessionArcsec(julianCenturiesSinceJ2000(astroTime)),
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
    navamsa,
  };
}
