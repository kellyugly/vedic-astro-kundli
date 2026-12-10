/**
 * lib/vedic-math.ts  (server only: uses the native Swiss Ephemeris)
 * ---------------------------------------------------------------------------
 * calculateKundli(date, time, lat, lon) -> Kundli
 *
 * Positions, ascendant and Chitra Paksha (Lahiri) ayanamsa come from the
 * Swiss Ephemeris with the data files in ./ephe (years 1800-2399).
 * Rahu is the mean lunar node. Houses are whole-sign.
 * `date` + `time` are UTC unless they carry an offset such as "+05:30".
 * ---------------------------------------------------------------------------
 */

import path from "node:path";
import * as swe from "sweph";
import { NAKSHATRAS, NAKSHATRA_LORDS, ZODIAC_SIGNS, type NakshatraName, type ZodiacSign } from "./zodiac.ts";

export { NAKSHATRAS, NAKSHATRA_LORDS, ZODIAC_SIGNS };
export type { NakshatraName, ZodiacSign };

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

/** Ayanamsa name. */
export const AYANAMSA_NAME = "Lahiri";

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
  /** Apparently moving backwards. */
  retrograde?: boolean;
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
  /** Mean ayanamsa (without nutation), degrees. */
  meanValue: number;

  /** Precision model identifier. */
  model?: string;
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
  /** Sade Sati periods for 100 years from birth. */
  sadeSati: SadeSatiPeriod[];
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
    case "Fixed": return (i + 8) % SIGN_COUNT; // 9th sign from itself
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
 * Swiss Ephemeris
 * ------------------------------------------------------------------------- */

const SWE_BODIES: ReadonlyArray<{ name: SiderealPlanetName; id: number }> = [
  { name: "Sun", id: swe.constants.SE_SUN },
  { name: "Moon", id: swe.constants.SE_MOON },
  { name: "Mercury", id: swe.constants.SE_MERCURY },
  { name: "Venus", id: swe.constants.SE_VENUS },
  { name: "Mars", id: swe.constants.SE_MARS },
  { name: "Jupiter", id: swe.constants.SE_JUPITER },
  { name: "Saturn", id: swe.constants.SE_SATURN },
  { name: "Uranus", id: swe.constants.SE_URANUS },
  { name: "Neptune", id: swe.constants.SE_NEPTUNE },
  { name: "Pluto", id: swe.constants.SE_PLUTO },
  { name: "Rahu", id: swe.constants.SE_MEAN_NODE },
];

/** One body. Fails loudly instead of silently using the lower-precision fallback. */
function position(jdUt: number, id: number, sidereal: boolean) {
  const flags =
    swe.constants.SEFLG_SWIEPH | swe.constants.SEFLG_SPEED | (sidereal ? swe.constants.SEFLG_SIDEREAL : 0);
  const result = swe.calc_ut(jdUt, id, flags);
  const isNode = id === swe.constants.SE_MEAN_NODE;
  if (result.flag < 0 || (!isNode && !(result.flag & swe.constants.SEFLG_SWIEPH))) {
    throw new RangeError(`Swiss Ephemeris data unavailable for this date (supported: 1800-2399). ${result.error}`);
  }
  return { longitude: normalizeDegrees(result.data[0]), latitude: result.data[1], speed: result.data[3] };
}

export interface SadeSatiPeriod {
  /** Rising: Saturn 12th from the Moon; Peak: over the Moon sign; Setting: 2nd. */
  phase: "Rising" | "Peak" | "Setting";
  start: string;
  end: string;
}

/** Saturn's passes through the 12th, 1st and 2nd signs from the Moon (to the nearest 5 days). */
function sadeSatiPeriods(birthJd: number, moonSignIndex: number): SadeSatiPeriod[] {
  const phases = ["Rising", "Peak", "Setting"] as const;
  const isoOf = (jd: number) => new Date((jd - 2440587.5) * 86_400_000).toISOString().slice(0, 10);
  const lastJd = Math.min(birthJd + 100 * 365.25, 2597000); // stay inside the data files
  const periods: SadeSatiPeriod[] = [];
  let current: SadeSatiPeriod | null = null;
  for (let jd = birthJd; jd < lastJd; jd += 5) {
    const sign = Math.floor(position(jd, swe.constants.SE_SATURN, true).longitude / 30);
    const phase = phases[(sign - moonSignIndex + 13) % 12];
    if (current && current.phase !== phase) current = null;
    if (!phase) continue;
    if (!current) {
      current = { phase, start: isoOf(jd), end: isoOf(jd) };
      periods.push(current);
    }
    current.end = isoOf(jd + 5);
  }
  return periods;
}

function makeSiderealPlanet(
  name: SiderealPlanetName,
  longitude: number,
  tropicalLongitude: number,
  latitude: number,
  ayanamsa: number,
): SiderealPlanet {
  const siderealLongitude = normalizeDegrees(longitude);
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
 * normalized to [0, 360). scripts/verify-matching.mts checks it against Swiss
 * Ephemeris. Latitude is clamped just inside the poles to keep tan(phi) finite.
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
  const y = Math.cos(theta);
  const x = -(Math.sin(eps) * Math.tan(phi) + Math.cos(eps) * Math.sin(theta));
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
  swe.set_ephe_path(path.join(process.cwd(), "ephe"));
  swe.set_sid_mode(swe.constants.SE_SIDM_LAHIRI, 0, 0);
  const julian = swe.utc_to_jd(
    instant.getUTCFullYear(),
    instant.getUTCMonth() + 1,
    instant.getUTCDate(),
    instant.getUTCHours(),
    instant.getUTCMinutes(),
    instant.getUTCSeconds() + instant.getUTCMilliseconds() / 1000,
    swe.constants.SE_GREG_CAL,
  );
  const jdUt = julian.data[1];

  /* ---- sidereal time ---- */
  const gast = normalizeHours(swe.sidtime(jdUt));
  const lst = normalizeHours(gast + lon / 15);
  const lstDegrees = normalizeDegrees(lst * 15);
  const obliquity = swe.calc_ut(jdUt, swe.constants.SE_ECL_NUT, 0).data[0];

  /* ---- ayanamsa: mean value for display; applied value includes nutation ---- */
  const meanAyanamsa = swe.get_ayanamsa_ex_ut(jdUt, swe.constants.SEFLG_SWIEPH | swe.constants.SEFLG_NONUT).data;
  const sunTropical = position(jdUt, swe.constants.SE_SUN, false).longitude;
  const sunSidereal = position(jdUt, swe.constants.SE_SUN, true).longitude;
  const ayanamsaValue = normalizeDegrees(sunTropical - sunSidereal);

  /* ---- sidereal planets (classical, outer, Rahu, then Ketu opposite) ---- */
  const planets: SiderealPlanet[] = SWE_BODIES.map(({ name, id }) => {
    const sidereal = position(jdUt, id, true);
    const tropical = position(jdUt, id, false);
    const planet = makeSiderealPlanet(name, sidereal.longitude, tropical.longitude, sidereal.latitude, ayanamsaValue);
    planet.retrograde = sidereal.speed < 0;
    return planet;
  });
  const rahu = planets[planets.length - 1];
  planets.push(
    makeSiderealPlanet("Ketu", rahu.siderealLongitude + 180, rahu.tropicalLongitude + 180, 0, ayanamsaValue),
  );

  const siderealPlanets = {} as Record<SiderealPlanetName, SiderealPlanet>;
  for (const p of planets) siderealPlanets[p.name] = p;
  // The mean nodes always move backwards.
  siderealPlanets.Rahu.retrograde = true;
  siderealPlanets.Ketu.retrograde = true;
  const sadeSati = sadeSatiPeriods(jdUt, siderealPlanets.Moon.signIndex);

  /* ---- ascendant (lagna) ---- */
  const ascSidereal = normalizeDegrees(
    swe.houses_ex2(jdUt, swe.constants.SEFLG_SIDEREAL, lat, lon, "W").data.points[0],
  );
  const ascTropical = normalizeDegrees(swe.houses_ex2(jdUt, 0, lat, lon, "W").data.points[0]);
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
      meanValue: meanAyanamsa,
      model: "Swiss Ephemeris SE_SIDM_LAHIRI",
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
    sadeSati,
  };
}

/**
 * Only the planets, for work that needs the sky on many days (a month or a year of rashifal).
 * Same positions as calculateKundli, without the houses, divisional charts and Sade Sati search.
 */
export function calculateSky(date: KundliDateInput, time: KundliTimeInput): Kundli {
  const instant = parseKundliInstant(date, time);
  swe.set_ephe_path(path.join(process.cwd(), "ephe"));
  swe.set_sid_mode(swe.constants.SE_SIDM_LAHIRI, 0, 0);
  const jdUt = swe.utc_to_jd(
    instant.getUTCFullYear(), instant.getUTCMonth() + 1, instant.getUTCDate(),
    instant.getUTCHours(), instant.getUTCMinutes(), instant.getUTCSeconds(), swe.constants.SE_GREG_CAL,
  ).data[1];
  const ayanamsaValue = normalizeDegrees(position(jdUt, swe.constants.SE_SUN, false).longitude - position(jdUt, swe.constants.SE_SUN, true).longitude);
  const planets = SWE_BODIES.filter(({ name }) => !["Uranus", "Neptune", "Pluto"].includes(name)).map(({ name, id }) => {
    const sidereal = position(jdUt, id, true);
    const planet = makeSiderealPlanet(name, sidereal.longitude, position(jdUt, id, false).longitude, sidereal.latitude, ayanamsaValue);
    planet.retrograde = sidereal.speed < 0;
    return planet;
  });
  const rahu = planets[planets.length - 1];
  planets.push(makeSiderealPlanet("Ketu", rahu.siderealLongitude + 180, rahu.tropicalLongitude + 180, 0, ayanamsaValue));
  const siderealPlanets = {} as Record<SiderealPlanetName, SiderealPlanet>;
  for (const p of planets) siderealPlanets[p.name] = p;
  return { siderealPlanets } as unknown as Kundli;
}
