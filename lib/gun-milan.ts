/**
 * lib/gun-milan.ts
 * ---------------------------------------------------------------------------
 * GUN MILAN — the full 36-point Ashta Koota matchmaking system (Kundali
 * matching) for Vedic (Jyotish) astrology.
 *
 * ASHTA KOOTA — 8 kootas, 36 points total. Only the Moon's placement at
 * birth is used (sidereal, Lahiri; Moon rashi + nakshatra + pada + degree).
 *
 *   Koota         Max  Basis
 *   -----------   ---  -----------------------------------------------------
 *   1. Varna       1   Moon rashi -> caste rank; groom's varna >= bride's
 *   2. Vashya      2   Moon rashi (+degree) -> vashya class domination
 *   3. Tara        3   Nakshatra distance, both directions (tara of 9)
 *   4. Yoni        4   Nakshatra -> animal yoni; same / neutral / enemy
 *   5. Graha Maitri 5  Moon rashi LORDS; naisargika (natural) friendship
 *   6. Gana        6   Nakshatra -> Deva / Manushya / Rakshasa gana
 *   7. Bhakoot     7   Moon rashi relative distance; 2-12/5-9/6-8 are dosha
 *   8. Nadi        8   Nakshatra -> Adi / Madhya / Antya nadi; same = dosha
 *   -----------   ---
 *   TOTAL         36
 *
 * DOSHA BHANGA (cancellation). A 0 in Gana, Bhakoot or Nadi is a dosha.
 *   - GRAHA MAITRI rule (all three): the Moon-sign lords are the same planet
 *     or mutual natural friends -> cancelled, full points restored.
 *   - Nadi also: same rashi/different nakshatra; same nakshatra/different
 *     rashi; same nakshatra/different pada. Identical star+pada never cancels.
 * A 0 in any other koota is not a dosha and its points are not restored.
 *
 * SCORING CONVENTIONS (classical sources vary; choices below are explicit
 * and data-driven so cells can be re-tuned against a reference text):
 *   - Roles: "boy"/groom first, "girl"/bride second; some kootas (Varna,
 *     Gana, Bhakoot-lord check) are directional, exactly as classical.
 *   - Houses are WHOLE-SIGN (rashi-based), consistent with lib/vedic-math.
 *
 * INPUT: anything exposing a Moon placement. `matchFromKundli` accepts a
 * full `Kundli`; `computeAshtaKoota` accepts `MoonPlacement`s.
 * ---------------------------------------------------------------------------
 */

import { NAKSHATRAS, NAKSHATRA_LORDS, ZODIAC_SIGNS, type ZodiacSign } from "./zodiac.ts";
import type { Kundli } from "./vedic-math.ts";

/* ---------------------------------------------------------------------------
 * Constants
 * ------------------------------------------------------------------------- */

export const ASHTA_KOOTA_MAX_SCORE = 36;

export const KOOTA_NAMES = [
  "Varna",
  "Vashya",
  "Tara",
  "Yoni",
  "GrahaMaitri",
  "Gana",
  "Bhakoot",
  "Nadi",
] as const;

export type KootaName = (typeof KOOTA_NAMES)[number];

export const KOOTA_MAX: Record<KootaName, number> = {
  Varna: 1,
  Vashya: 2,
  Tara: 3,
  Yoni: 4,
  GrahaMaitri: 5,
  Gana: 6,
  Bhakoot: 7,
  Nadi: 8,
};

/** Classical verdict bands on the final 0-36 score. */
export const VERDICT_THRESHOLDS = {
  EXCELLENT: 33, // 33-36
  GOOD: 25, // 25-32
  AVERAGE: 18, // 18-24
  // Remedial Support Recommended: 0-17
} as const;

export type MatchVerdict = "Excellent" | "Good" | "Average" | "Remedial Support Recommended";

/* ---------------------------------------------------------------------------
 * Planets & natural (naisargika) friendship
 * ------------------------------------------------------------------------- */

export const PLANETS = [
  "Sun",
  "Moon",
  "Mars",
  "Mercury",
  "Jupiter",
  "Venus",
  "Saturn",
] as const;

export type PlanetName = (typeof PLANETS)[number];

export type Friendship = "friend" | "neutral" | "enemy";

/**
 * Naisargika Maitri (natural friendship). Self-relation is not listed;
 * callers treat planet === planet specially. This table is directional in
 * principle; `areMutualFriends` checks both directions.
 */
export const NATURAL_FRIENDSHIP: Record<PlanetName, Record<PlanetName, Friendship>> = {
  Sun: { Sun: "friend", Moon: "friend", Mars: "friend", Mercury: "neutral", Jupiter: "friend", Venus: "enemy", Saturn: "enemy" },
  Moon: { Sun: "friend", Moon: "friend", Mars: "neutral", Mercury: "friend", Jupiter: "neutral", Venus: "neutral", Saturn: "neutral" },
  Mars: { Sun: "friend", Moon: "friend", Mars: "friend", Mercury: "enemy", Jupiter: "friend", Venus: "neutral", Saturn: "neutral" },
  Mercury: { Sun: "friend", Moon: "enemy", Mars: "neutral", Mercury: "friend", Jupiter: "neutral", Venus: "friend", Saturn: "neutral" },
  Jupiter: { Sun: "friend", Moon: "friend", Mars: "friend", Mercury: "enemy", Jupiter: "friend", Venus: "enemy", Saturn: "neutral" },
  Venus: { Sun: "enemy", Moon: "enemy", Mars: "neutral", Mercury: "friend", Jupiter: "neutral", Venus: "friend", Saturn: "friend" },
  Saturn: { Sun: "enemy", Moon: "enemy", Mars: "enemy", Mercury: "friend", Jupiter: "neutral", Venus: "friend", Saturn: "friend" },
};

/** Natural relation `a` has toward `b`. Same planet -> "friend". */
export function naturalRelation(a: PlanetName, b: PlanetName): Friendship {
  if (a === b) return "friend";
  return NATURAL_FRIENDSHIP[a][b];
}

/** Mutual natural friendship: both directions are "friend" (distinct planets). */
export function areMutualFriends(a: PlanetName, b: PlanetName): boolean {
  if (a === b) return false;
  return naturalRelation(a, b) === "friend" && naturalRelation(b, a) === "friend";
}

/** True if `a` regards `b` as a friend (one direction is enough). */
export function isFriend(a: PlanetName, b: PlanetName): boolean {
  return naturalRelation(a, b) === "friend";
}

/* ---------------------------------------------------------------------------
 * Moon rashi -> lord
 * ------------------------------------------------------------------------- */

/** Rashi (Moon-sign) lords, ordered Aries..Pisces. */
export const RASHI_LORDS: PlanetName[] = [
  "Mars", // Aries
  "Venus", // Taurus
  "Mercury", // Gemini
  "Moon", // Cancer
  "Sun", // Leo
  "Mercury", // Virgo
  "Venus", // Libra
  "Mars", // Scorpio
  "Jupiter", // Sagittarius
  "Saturn", // Capricorn
  "Saturn", // Aquarius
  "Jupiter", // Pisces
];

export function rashiLord(rashiIndex: number): PlanetName {
  const i = ((rashiIndex % 12) + 12) % 12;
  return RASHI_LORDS[i];
}

export function rashiName(rashiIndex: number): ZodiacSign {
  const i = ((rashiIndex % 12) + 12) % 12;
  return ZODIAC_SIGNS[i];
}

/* ---------------------------------------------------------------------------
 * 1. VARNA (1 point)
 * Caste rank from Moon rashi; groom's varna must not be lower than bride's.
 * ------------------------------------------------------------------------- */

export type Varna = "Brahmin" | "Kshatriya" | "Vaishya" | "Shudra";

/** Varna rank: higher = "purer". */
export const VARNA_RANK: Record<Varna, number> = {
  Shudra: 1,
  Vaishya: 2,
  Kshatriya: 3,
  Brahmin: 4,
};

/** Varna by Moon rashi, ordered Aries..Pisces. */
export const RASHI_VARNA: Varna[] = [
  "Kshatriya", // Aries
  "Vaishya", // Taurus
  "Shudra", // Gemini
  "Brahmin", // Cancer
  "Kshatriya", // Leo
  "Vaishya", // Virgo
  "Shudra", // Libra
  "Brahmin", // Scorpio
  "Kshatriya", // Sagittarius
  "Vaishya", // Capricorn
  "Shudra", // Aquarius
  "Brahmin", // Pisces
];

export function varnaOf(rashiIndex: number): Varna {
  const i = ((rashiIndex % 12) + 12) % 12;
  return RASHI_VARNA[i];
}

/* ---------------------------------------------------------------------------
 * 2. VASHYA (2 points)
 * Domination classes. Classic degree-sensitive halves for Sagittarius /
 * Capricorn / Scorpio are honored when `degreeInSign` is provided.
 * ------------------------------------------------------------------------- */

export type VashyaClass = "Nara" | "Chatushpada" | "Jalachara" | "Vanachara" | "Keeta";

export const VASHYA_CLASSES: VashyaClass[] = ["Nara", "Chatushpada", "Jalachara", "Vanachara", "Keeta"];

export function vashyaOf(rashiIndex: number, degreeInSign = 0): VashyaClass {
  const i = ((rashiIndex % 12) + 12) % 12;
  switch (i) {
    case 0: return "Chatushpada"; // Aries
    case 1: return "Chatushpada"; // Taurus
    case 2: return "Nara"; // Gemini
    case 3: return "Jalachara"; // Cancer
    case 4: return "Vanachara"; // Leo
    case 5: return "Nara"; // Virgo
    case 6: return "Nara"; // Libra
    case 7: return "Keeta"; // Scorpio
    case 8: // Sagittarius — classic halves: Nara (0-15°) / Chatushpada (15-30°)
      return degreeInSign < 15 ? "Nara" : "Chatushpada";
    case 9: // Capricorn — Chatushpada (0-15°) / Jalachara (15-30°)
      return degreeInSign < 15 ? "Chatushpada" : "Jalachara";
    case 10: return "Nara"; // Aquarius
    case 11: return "Jalachara"; // Pisces
    default: return "Nara";
  }
}

/**
 * Vashya scoring matrix (groom row, bride column), 0 / 0.5 / 1 / 2.
 * Same class = 2. Classical sources vary in the cross cells; the table
 * below is explicit + symmetric.
 */
export const VASHYA_MATRIX: Record<VashyaClass, Record<VashyaClass, number>> = {
  Nara: { Nara: 2, Chatushpada: 1, Jalachara: 1, Vanachara: 0.5, Keeta: 1 },
  Chatushpada: { Nara: 1, Chatushpada: 2, Jalachara: 0.5, Vanachara: 1, Keeta: 0.5 },
  Jalachara: { Nara: 1, Chatushpada: 0.5, Jalachara: 2, Vanachara: 1, Keeta: 1 },
  Vanachara: { Nara: 0.5, Chatushpada: 1, Jalachara: 1, Vanachara: 2, Keeta: 1 },
  Keeta: { Nara: 1, Chatushpada: 0.5, Jalachara: 1, Vanachara: 1, Keeta: 2 },
};

/* ---------------------------------------------------------------------------
 * 3. TARA (3 points)
 * Nakshatra distance in both directions; 9 taras; 1.5 pts per favorable side.
 * ------------------------------------------------------------------------- */

export const TARA_NAMES = [
  "Janma", // 1
  "Sampat", // 2
  "Vipat", // 3
  "Kshema", // 4
  "Pratyari", // 5 (also Pratyak)
  "Sadhaka", // 6
  "Vadha", // 7 (also Naidhana)
  "Mitra", // 8
  "Ati-Mitra", // 9
] as const;

export type TaraName = (typeof TARA_NAMES)[number];

/** Favorable tara numbers (1-9): all except 3 (Vipat), 5 (Pratyari), 7 (Vadha). */
export const FAVORABLE_TARAS = new Set<number>([1, 2, 4, 6, 8, 9]);

/** Count from `fromNak` to `toNak` inclusive, wrapping (1..27). */
export function nakshatraCount(fromNak: number, toNak: number): number {
  const a = ((fromNak % 27) + 27) % 27;
  const b = ((toNak % 27) + 27) % 27;
  return ((b - a + 27) % 27) + 1;
}

/** Tara number 1..9 for star `toNak` counted from `fromNak`. */
export function taraNumber(fromNak: number, toNak: number): number {
  const count = nakshatraCount(fromNak, toNak);
  const r = count % 9;
  return r === 0 ? 9 : r;
}

export function taraName(tara: number): TaraName {
  return TARA_NAMES[((tara - 1) % 9 + 9) % 9];
}

export function isFavorableTara(tara: number): boolean {
  return FAVORABLE_TARAS.has(tara);
}

/* ---------------------------------------------------------------------------
 * 4. YONI (4 points)
 * Nakshatra -> animal (+sex). 14 animals; 7 classical enemy pairs.
 * Table below is a clean canonical variant; classical sources vary slightly.
 * Scored with the standard 14x14 table: 4 same animal ... 0 enemy pair.
 * ------------------------------------------------------------------------- */

export const YONI_ANIMALS = [
  "Horse",
  "Elephant",
  "Goat",
  "Snake",
  "Deer",
  "Dog",
  "Cat",
  "Rat",
  "Lion",
  "Mongoose",
  "Buffalo",
  "Tiger",
  "Cow",
  "Monkey",
] as const;

export type YoniAnimal = (typeof YONI_ANIMALS)[number];
export type YoniSex = "M" | "F";

export interface YoniInfo {
  animal: YoniAnimal;
  sex: YoniSex;
}

/** 7 classical enemy (vaira) pairs — symmetric. */
export const YONI_ENEMY_PAIRS: Array<[YoniAnimal, YoniAnimal]> = [
  ["Horse", "Buffalo"],
  ["Elephant", "Lion"],
  ["Goat", "Monkey"],
  ["Snake", "Mongoose"],
  ["Deer", "Dog"],
  ["Cat", "Rat"],
  ["Tiger", "Cow"],
];

const YONI_ENEMY_SET = new Set<string>(
  YONI_ENEMY_PAIRS.flatMap(([a, b]) => [`${a}|${b}`, `${b}|${a}`]),
);

export function yoniAreEnemies(a: YoniAnimal, b: YoniAnimal): boolean {
  return YONI_ENEMY_SET.has(`${a}|${b}`);
}

/** Nakshatra -> yoni, Ashwini..Revati. "Goat" = Mesha (sheep/ram). */
export const NAKSHATRA_YONI: YoniInfo[] = [
  { animal: "Horse", sex: "M" }, // Ashwini
  { animal: "Elephant", sex: "M" }, // Bharani
  { animal: "Goat", sex: "F" }, // Krittika
  { animal: "Snake", sex: "M" }, // Rohini
  { animal: "Snake", sex: "F" }, // Mrigashira
  { animal: "Dog", sex: "F" }, // Ardra
  { animal: "Cat", sex: "F" }, // Punarvasu
  { animal: "Goat", sex: "M" }, // Pushya
  { animal: "Cat", sex: "M" }, // Ashlesha
  { animal: "Rat", sex: "M" }, // Magha
  { animal: "Rat", sex: "F" }, // Purva Phalguni
  { animal: "Cow", sex: "M" }, // Uttara Phalguni
  { animal: "Buffalo", sex: "F" }, // Hasta
  { animal: "Tiger", sex: "F" }, // Chitra
  { animal: "Buffalo", sex: "M" }, // Swati
  { animal: "Tiger", sex: "M" }, // Vishakha
  { animal: "Deer", sex: "F" }, // Anuradha
  { animal: "Deer", sex: "M" }, // Jyeshtha
  { animal: "Dog", sex: "M" }, // Mula
  { animal: "Monkey", sex: "M" }, // Purva Ashadha
  { animal: "Mongoose", sex: "M" }, // Uttara Ashadha
  { animal: "Monkey", sex: "F" }, // Shravana
  { animal: "Lion", sex: "F" }, // Dhanishta
  { animal: "Horse", sex: "F" }, // Shatabhisha
  { animal: "Lion", sex: "M" }, // Purva Bhadrapada
  { animal: "Cow", sex: "F" }, // Uttara Bhadrapada
  { animal: "Elephant", sex: "F" }, // Revati
];

/** Standard 14x14 Yoni table; rows and columns follow YONI_TABLE_ORDER. */
export const YONI_TABLE_ORDER: string[] = [
  "Horse", "Elephant", "Goat", "Snake", "Dog", "Cat", "Rat",
  "Cow", "Buffalo", "Tiger", "Deer", "Monkey", "Mongoose", "Lion",
];
export const YONI_TABLE: number[][] = [
  [4, 2, 2, 3, 2, 2, 2, 1, 0, 1, 3, 3, 2, 1],
  [2, 4, 3, 3, 2, 2, 2, 2, 3, 1, 2, 3, 2, 0],
  [2, 3, 4, 2, 1, 2, 1, 3, 3, 1, 3, 0, 3, 1], // Sheep-Deer = 3, checked against an AstroSage report
  [3, 3, 2, 4, 2, 1, 1, 1, 1, 2, 2, 2, 0, 2],
  [2, 2, 1, 2, 4, 2, 1, 2, 2, 1, 0, 2, 1, 1],
  [2, 2, 2, 1, 2, 4, 0, 2, 2, 1, 3, 3, 2, 1],
  [2, 2, 1, 1, 1, 0, 4, 2, 2, 2, 2, 2, 1, 2],
  [1, 2, 3, 1, 2, 2, 2, 4, 3, 0, 3, 2, 2, 1],
  [0, 3, 3, 1, 2, 2, 2, 3, 4, 1, 2, 2, 2, 1],
  [1, 1, 1, 2, 1, 1, 2, 0, 1, 4, 1, 1, 2, 1],
  [3, 2, 3, 2, 0, 3, 2, 3, 2, 1, 4, 2, 2, 1],
  [3, 3, 0, 2, 2, 3, 2, 2, 2, 1, 2, 4, 3, 2],
  [2, 2, 3, 0, 1, 2, 1, 2, 2, 2, 2, 3, 4, 2],
  [1, 0, 1, 2, 1, 1, 2, 1, 1, 1, 1, 2, 2, 4],
];

export const YONI_OF_NAKSHATRA: YoniInfo[] = NAKSHATRA_YONI;

export function yoniOf(nakshatraIndex: number): YoniInfo {
  const i = ((nakshatraIndex % 27) + 27) % 27;
  return YONI_OF_NAKSHATRA[i];
}

/* ---------------------------------------------------------------------------
 * 5. GANA (6 points)
 * ------------------------------------------------------------------------- */

export type Gana = "Deva" | "Manushya" | "Rakshasa";

/** Gana by nakshatra, ordered Ashwini..Revati (27). */
export const NAKSHATRA_GANA: Gana[] = [
  "Deva", // Ashwini
  "Manushya", // Bharani
  "Rakshasa", // Krittika
  "Manushya", // Rohini
  "Deva", // Mrigashira
  "Manushya", // Ardra
  "Deva", // Punarvasu
  "Deva", // Pushya
  "Rakshasa", // Ashlesha
  "Rakshasa", // Magha
  "Manushya", // Purva Phalguni
  "Manushya", // Uttara Phalguni
  "Deva", // Hasta
  "Rakshasa", // Chitra
  "Deva", // Swati
  "Rakshasa", // Vishakha
  "Deva", // Anuradha
  "Rakshasa", // Jyeshtha
  "Rakshasa", // Mula
  "Manushya", // Purva Ashadha
  "Manushya", // Uttara Ashadha
  "Deva", // Shravana
  "Rakshasa", // Dhanishta
  "Rakshasa", // Shatabhisha
  "Manushya", // Purva Bhadrapada
  "Manushya", // Uttara Bhadrapada
  "Deva", // Revati
];

export function ganaOf(nakshatraIndex: number): Gana {
  const i = ((nakshatraIndex % 27) + 27) % 27;
  return NAKSHATRA_GANA[i];
}

/* ---------------------------------------------------------------------------
 * 7. BHAKOOT (7 points) — relative Moon-sign distance
 * ------------------------------------------------------------------------- */

/** 1-based distance from sign `a` to sign `b` (1..12). */
export function rashiDistance(a: number, b: number): number {
  const x = ((a % 12) + 12) % 12;
  const y = ((b % 12) + 12) % 12;
  return ((y - x + 12) % 12) + 1;
}

/** Bhakoot-dosha relative-distance pairs (ordered pair, complementary). */
export const BHAKOOT_DOSHA_PAIRS: Array<[number, number]> = [
  [2, 12], // dwirdwadasha
  [5, 9], // pancha-nava
  [6, 8], // shadashtaka
];

export function isBhakootDosha(boyRashi: number, girlRashi: number): boolean {
  const d1 = rashiDistance(boyRashi, girlRashi);
  const d2 = rashiDistance(girlRashi, boyRashi);
  return BHAKOOT_DOSHA_PAIRS.some(([a, b]) => (a === d1 && b === d2) || (a === d2 && b === d1));
}

/* ---------------------------------------------------------------------------
 * 8. NADI (8 points)
 * ------------------------------------------------------------------------- */

export type Nadi = "Adi" | "Madhya" | "Antya";

/** Nadi names (also Vata/Pitta/Kapha). */
export const NADI_NAMES: Nadi[] = ["Adi", "Madhya", "Antya"];
export const NADI_ALIASES: Record<Nadi, string> = { Adi: "Vata", Madhya: "Pitta", Antya: "Kapha" };

/** Nadi by nakshatra, ordered Ashwini..Revati (27), 9 each. */
export const NAKSHATRA_NADI: Nadi[] = [
  "Adi", // Ashwini
  "Madhya", // Bharani
  "Antya", // Krittika
  "Antya", // Rohini
  "Madhya", // Mrigashira
  "Adi", // Ardra
  "Adi", // Punarvasu
  "Madhya", // Pushya
  "Antya", // Ashlesha
  "Antya", // Magha
  "Madhya", // Purva Phalguni
  "Adi", // Uttara Phalguni
  "Adi", // Hasta
  "Madhya", // Chitra
  "Antya", // Swati
  "Antya", // Vishakha
  "Madhya", // Anuradha
  "Adi", // Jyeshtha
  "Adi", // Mula
  "Madhya", // Purva Ashadha
  "Antya", // Uttara Ashadha
  "Antya", // Shravana
  "Madhya", // Dhanishta
  "Adi", // Shatabhisha
  "Adi", // Purva Bhadrapada
  "Madhya", // Uttara Bhadrapada
  "Antya", // Revati
];

export function nadiOf(nakshatraIndex: number): Nadi {
  const i = ((nakshatraIndex % 27) + 27) % 27;
  return NAKSHATRA_NADI[i];
}

/* ---------------------------------------------------------------------------
 * Moon placement
 * ------------------------------------------------------------------------- */

export interface MoonPlacement {
  /** Moon sidereal rashi index 0..11. */
  rashiIndex: number;
  /** Moon rashi name. */
  rashi?: ZodiacSign;
  /** Moon nakshatra index 0..26. */
  nakshatraIndex: number;
  /** Moon nakshatra name. */
  nakshatra?: string;
  /** Nakshatra pada 1..4. */
  pada: number;
  /** Degree within rashi (for vashya halves). */
  degreeInSign?: number;
  /** Sidereal longitude of Moon (optional). */
  longitude?: number;
}

export function moonPlacementFromKundli(kundli: Kundli): MoonPlacement {
  const moon = kundli.siderealPlanets.Moon;
  return {
    rashiIndex: moon.signIndex,
    rashi: moon.sign,
    nakshatraIndex: moon.nakshatraIndex,
    nakshatra: moon.nakshatra,
    pada: moon.pada,
    degreeInSign: moon.degreeInSign,
    longitude: moon.siderealLongitude,
  };
}

/* ---------------------------------------------------------------------------
 * Koota results
 * ------------------------------------------------------------------------- */

export interface KootaResult {
  koota: KootaName;
  score: number;
  max: number;
  /** Raw score before any Dosha Bhanga cancellation. */
  rawScore: number;
  /** Whether a dosha was present before cancellation. */
  dosha: boolean;
  /** Whether Dosha Bhanga cancelled the dosha. */
  bhanga: boolean;
  /** Human-readable bhanga reasons. */
  bhangaReasons: string[];
  /** Effective score used in the total. */
  effectiveScore: number;
  details: Record<string, unknown>;
}

export interface DoshaBhangaSummary {
  nadi: { dosha: boolean; cancelled: boolean; reasons: string[] };
  bhakoot: { dosha: boolean; cancelled: boolean; reasons: string[] };
  gana?: { dosha: boolean; cancelled: boolean; reasons: string[] };
}

export interface AshtaKootaResult {
  system: "AshtaKoota";
  maxScore: number;
  /** Final total 0..36 (effective scores after Dosha Bhanga). */
  totalScore: number;
  /** Total before Dosha Bhanga cancellations. */
  rawTotalScore: number;
  /** Match verdict derived from totalScore + exceptions. */
  verdict: MatchVerdict;
  kootas: Record<KootaName, KootaResult>;
  /** Ordered list of koota results. */
  list: KootaResult[];
  doshaBhanga: DoshaBhangaSummary;
  boy: MoonPlacement;
  girl: MoonPlacement;
}

/* ---------------------------------------------------------------------------
 * Verdict
 * ------------------------------------------------------------------------- */

export function matchVerdict(totalScore: number): MatchVerdict {
  if (totalScore >= VERDICT_THRESHOLDS.EXCELLENT) return "Excellent";
  if (totalScore >= VERDICT_THRESHOLDS.GOOD) return "Good";
  if (totalScore >= VERDICT_THRESHOLDS.AVERAGE) return "Average";
  return "Remedial Support Recommended";
}

/* ---------------------------------------------------------------------------
 * Individual koota computations
 * ------------------------------------------------------------------------- */

function koota(
  name: KootaName,
  rawScore: number,
  max: number,
  opts: {
    dosha?: boolean;
    bhanga?: boolean;
    bhangaReasons?: string[];
    effectiveScore?: number;
    details?: Record<string, unknown>;
  } = {},
): KootaResult {
  const effective = opts.effectiveScore ?? rawScore;
  return {
    koota: name,
    score: effective,
    max,
    rawScore,
    dosha: opts.dosha ?? false,
    bhanga: opts.bhanga ?? false,
    bhangaReasons: opts.bhangaReasons ?? [],
    effectiveScore: effective,
    details: opts.details ?? {},
  };
}

/** "Friendly" Moon-sign lords: one planet rules both signs, or mutual natural friends. */
export function moonLordFriendship(boyRashi: number, girlRashi: number): string | null {
  const a = rashiLord(boyRashi);
  const b = rashiLord(girlRashi);
  if (a === b) return `${a} rules both Moon signs`;
  if (areMutualFriends(a, b)) return `${a} and ${b} are mutual natural friends`;
  return null;
}

/* ---- 1. Varna ---- */
export function computeVarna(boyRashi: number, girlRashi: number): KootaResult {
  const boyVarna = varnaOf(boyRashi);
  const girlVarna = varnaOf(girlRashi);
  const score = VARNA_RANK[boyVarna] >= VARNA_RANK[girlVarna] ? 1 : 0;
  return koota("Varna", score, KOOTA_MAX.Varna, {
    details: {
      boyVarna,
      girlVarna,
      boyRank: VARNA_RANK[boyVarna],
      girlRank: VARNA_RANK[girlVarna],
      rule: "groom varna rank >= bride varna rank -> 1",
    },
  });
}

/* ---- 2. Vashya ---- */
export function computeVashya(boy: MoonPlacement, girl: MoonPlacement): KootaResult {
  const boyClass = vashyaOf(boy.rashiIndex, boy.degreeInSign ?? 0);
  const girlClass = vashyaOf(girl.rashiIndex, girl.degreeInSign ?? 0);
  const score = VASHYA_MATRIX[boyClass][girlClass];
  return koota("Vashya", score, KOOTA_MAX.Vashya, {
    details: { boyVashya: boyClass, girlVashya: girlClass, matrix: "groom x bride" },
  });
}

/* ---- 3. Tara ---- */
export function computeTara(boy: MoonPlacement, girl: MoonPlacement): KootaResult {
  const boyToGirl = taraNumber(boy.nakshatraIndex, girl.nakshatraIndex); // girl counted from boy
  const girlToBoy = taraNumber(girl.nakshatraIndex, boy.nakshatraIndex); // boy counted from girl
  const half = KOOTA_MAX.Tara / 2; // 1.5
  const girlFavorable = isFavorableTara(boyToGirl);
  const boyFavorable = isFavorableTara(girlToBoy);
  const score = (girlFavorable ? half : 0) + (boyFavorable ? half : 0);
  return koota("Tara", score, KOOTA_MAX.Tara, {
    details: {
      girlTaraFromBoy: { number: boyToGirl, name: taraName(boyToGirl), favorable: girlFavorable },
      boyTaraFromGirl: { number: girlToBoy, name: taraName(girlToBoy), favorable: boyFavorable },
      rule: "1.5 per favorable side; favorable = every tara except 3,5,7",
    },
  });
}

/* ---- 4. Yoni ---- */
export function computeYoni(boy: MoonPlacement, girl: MoonPlacement): KootaResult {
  const boyYoni = yoniOf(boy.nakshatraIndex);
  const girlYoni = yoniOf(girl.nakshatraIndex);
  const score =
    YONI_TABLE[YONI_TABLE_ORDER.indexOf(boyYoni.animal)][YONI_TABLE_ORDER.indexOf(girlYoni.animal)];
  const relation = ["enemy", "unfriendly", "neutral", "friendly", "same-animal"][score];
  return koota("Yoni", score, KOOTA_MAX.Yoni, {
    details: { boyYoni, girlYoni, relation },
  });
}

/* ---- 5. Graha Maitri ---- */
export function computeGrahaMaitri(boyRashi: number, girlRashi: number): KootaResult {
  const boyLord = rashiLord(boyRashi);
  const girlLord = rashiLord(girlRashi);
  let score: number;
  let relation: string;
  if (boyLord === girlLord) {
    score = 5; relation = "same-lord";
  } else {
    const a = naturalRelation(boyLord, girlLord); // boy-lord toward girl-lord
    const b = naturalRelation(girlLord, boyLord); // girl-lord toward boy-lord
    // classical 5-tier scoring
    if (a === "friend" && b === "friend") { score = 5; relation = "mutual-friend"; }
    else if ((a === "friend" && b === "neutral") || (a === "neutral" && b === "friend")) { score = 4; relation = "friend-neutral"; }
    else if (a === "neutral" && b === "neutral") { score = 3; relation = "mutual-neutral"; }
    else if ((a === "friend" && b === "enemy") || (a === "enemy" && b === "friend")) { score = 1; relation = "friend-enemy"; }
    else if ((a === "neutral" && b === "enemy") || (a === "enemy" && b === "neutral")) { score = 0.5; relation = "neutral-enemy"; }
    else { score = 0; relation = "mutual-enemy"; }
  }
  return koota("GrahaMaitri", score, KOOTA_MAX.GrahaMaitri, {
    details: {
      boyMoonLord: boyLord,
      girlMoonLord: girlLord,
      boyLordTowardGirlLord: naturalRelation(boyLord, girlLord),
      girlLordTowardBoyLord: naturalRelation(girlLord, boyLord),
      relation,
      scoring: "5/4/3/1/0.5/0 + same-lord=5",
    },
  });
}

/* ---- 6. Gana ---- */
export function computeGana(boy: MoonPlacement, girl: MoonPlacement): KootaResult {
  const boyGana = ganaOf(boy.nakshatraIndex); // groom
  const girlGana = ganaOf(girl.nakshatraIndex); // bride
  let score: number;
  let relation: string;
  if (boyGana === girlGana) { score = 6; relation = "same-gana"; }
  else if (boyGana === "Deva" && girlGana === "Manushya") { score = 6; relation = "Deva-groom + Manushya-bride"; }
  else if (boyGana === "Manushya" && girlGana === "Deva") { score = 5; relation = "Manushya-groom + Deva-bride"; }
  else if (boyGana === "Rakshasa" && girlGana !== "Rakshasa") { score = 1; relation = "Rakshasa-groom"; }
  else { score = 0; relation = `${boyGana}-groom + ${girlGana}-bride`; }
  const dosha = score === 0;
  const friendship = dosha ? moonLordFriendship(boy.rashiIndex, girl.rashiIndex) : null;
  return koota("Gana", score, KOOTA_MAX.Gana, {
    dosha,
    bhanga: friendship !== null,
    bhangaReasons: friendship ? [`Gana Dosha cancelled by Graha Maitri: ${friendship}.`] : [],
    effectiveScore: friendship ? KOOTA_MAX.Gana : score,
    details: { boyGana, girlGana, relation },
  });
}

/* ---- 7. Bhakoot (+ Bhakoot Dosha Bhanga) ---- */
export function computeBhakoot(boyRashi: number, girlRashi: number): KootaResult {
  const dosha = isBhakootDosha(boyRashi, girlRashi);
  const boyLord = rashiLord(boyRashi);
  const girlLord = rashiLord(girlRashi);
  const d1 = rashiDistance(boyRashi, girlRashi);
  const d2 = rashiDistance(girlRashi, boyRashi);
  const rawScore = dosha ? 0 : KOOTA_MAX.Bhakoot;

  const friendship = dosha ? moonLordFriendship(boyRashi, girlRashi) : null;
  const cancelled = friendship !== null;
  const bhangaReasons = friendship
    ? [`Bhakoot Dosha (${d1}-${d2}) cancelled by Graha Maitri: ${friendship}.`]
    : [];
  const effectiveScore = cancelled ? KOOTA_MAX.Bhakoot : rawScore;
  return koota("Bhakoot", rawScore, KOOTA_MAX.Bhakoot, {
    dosha,
    bhanga: cancelled,
    bhangaReasons,
    effectiveScore,
    details: {
      boyRashi: rashiName(boyRashi),
      girlRashi: rashiName(girlRashi),
      boyDistanceToGirl: d1,
      girlDistanceToBoy: d2,
      doshaPairs: BHAKOOT_DOSHA_PAIRS,
      boyMoonLord: boyLord,
      girlMoonLord: girlLord,
      lordsAreFriends: areMutualFriends(boyLord, girlLord),
      boyLordTowardGirlLord: naturalRelation(boyLord, girlLord),
      girlLordTowardBoyLord: naturalRelation(girlLord, boyLord),
    },
  });
}

/* ---- 8. Nadi (+ Nadi Dosha Bhanga) ---- */
export function computeNadi(boy: MoonPlacement, girl: MoonPlacement): KootaResult {
  const boyNadi = nadiOf(boy.nakshatraIndex);
  const girlNadi = nadiOf(girl.nakshatraIndex);
  const dosha = boyNadi === girlNadi;
  const rawScore = dosha ? 0 : KOOTA_MAX.Nadi;

  const sameRashi = boy.rashiIndex === girl.rashiIndex;
  const sameNakshatra = boy.nakshatraIndex === girl.nakshatraIndex;
  const samePada = boy.pada === girl.pada;
  // "different padas": the two nakshatra+pada positions differ.
  const padaKey = (m: MoonPlacement): string => `${m.nakshatraIndex}:${m.pada}`;
  const differentPada = padaKey(boy) !== padaKey(girl);

  const bhangaReasons: string[] = [];
  let cancelled = false;
  // Identical star AND pada is never cancelled, not even by friendly lords.
  if (dosha && differentPada) {
    const star = `${nakName(boy.nakshatraIndex)} pada ${boy.pada} and ${nakName(girl.nakshatraIndex)} pada ${girl.pada}`;
    if (sameRashi && !sameNakshatra) {
      bhangaReasons.push(`Nadi Dosha cancelled: same Moon sign with different birth stars (${star}).`);
    } else if (sameNakshatra && !sameRashi) {
      bhangaReasons.push(`Nadi Dosha cancelled: same birth star falling in different Moon signs (${star}).`);
    } else if (sameNakshatra && !samePada) {
      bhangaReasons.push(`Nadi Dosha cancelled: same birth star with different padas (${star}).`);
    }
    const friendship = moonLordFriendship(boy.rashiIndex, girl.rashiIndex);
    if (friendship) {
      bhangaReasons.push(`Nadi Dosha cancelled by Graha Maitri: ${friendship} (followed by some schools, not all).`);
    }
    cancelled = bhangaReasons.length > 0;
  }
  const effectiveScore = cancelled ? KOOTA_MAX.Nadi : rawScore;
  return koota("Nadi", rawScore, KOOTA_MAX.Nadi, {
    dosha,
    bhanga: cancelled,
    bhangaReasons,
    effectiveScore,
    details: {
      boyNadi,
      girlNadi,
      boyNadiAlias: NADI_ALIASES[boyNadi],
      girlNadiAlias: NADI_ALIASES[girlNadi],
      sameRashi,
      sameNakshatra,
      samePada,
      differentPada,
      boyNakshatra: nakName(boy.nakshatraIndex),
      girlNakshatra: nakName(girl.nakshatraIndex),
      boyPada: boy.pada,
      girlPada: girl.pada,
    },
  });
}

function nakName(index: number): string {
  return NAKSHATRAS[((index % 27) + 27) % 27];
}

/* ---------------------------------------------------------------------------
 * Full Ashta Koota
 * ------------------------------------------------------------------------- */

export function computeAshtaKoota(boy: MoonPlacement, girl: MoonPlacement): AshtaKootaResult {
  const Varna = computeVarna(boy.rashiIndex, girl.rashiIndex);
  const Vashya = computeVashya(boy, girl);
  const Tara = computeTara(boy, girl);
  const Yoni = computeYoni(boy, girl);
  const GrahaMaitri = computeGrahaMaitri(boy.rashiIndex, girl.rashiIndex);
  const Gana = computeGana(boy, girl);
  const Bhakoot = computeBhakoot(boy.rashiIndex, girl.rashiIndex);
  const Nadi = computeNadi(boy, girl);

  const list = [Varna, Vashya, Tara, Yoni, GrahaMaitri, Gana, Bhakoot, Nadi];
  const kootas = {} as Record<KootaName, KootaResult>;
  for (const k of list) kootas[k.koota] = k;

  const totalScore = round2(list.reduce((s, k) => s + k.effectiveScore, 0));
  const rawTotalScore = round2(list.reduce((s, k) => s + k.rawScore, 0));

  return {
    system: "AshtaKoota",
    maxScore: ASHTA_KOOTA_MAX_SCORE,
    totalScore,
    rawTotalScore,
    verdict: matchVerdict(totalScore),
    kootas,
    list,
    doshaBhanga: {
      gana: { dosha: Gana.dosha, cancelled: Gana.bhanga, reasons: Gana.bhangaReasons },
      nadi: {
        dosha: Nadi.dosha,
        cancelled: Nadi.bhanga,
        reasons: Nadi.bhangaReasons,
      },
      bhakoot: {
        dosha: Bhakoot.dosha,
        cancelled: Bhakoot.bhanga,
        reasons: Bhakoot.bhangaReasons,
      },
    },
    boy,
    girl,
  };
}

/** Accept full kundlis; extract Moon placements; run Ashta Koota. */
export function matchFromKundli(boyKundli: Kundli, girlKundli: Kundli): AshtaKootaResult {
  return computeAshtaKoota(moonPlacementFromKundli(boyKundli), moonPlacementFromKundli(girlKundli));
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

/* ---------------------------------------------------------------------------
 * Classical notes (documented; NOT auto-applied unless required above)
 * ------------------------------------------------------------------------- */

export const NADI_BHANGA_CLASSICAL_NOTES = [
  "Same Moon sign, different birth stars (applied).",
  "Same birth star, different Moon signs (applied).",
  "Same birth star, different padas (applied).",
  "Friendly Moon-sign lords (applied; followed by some schools only).",
] as const;

export const BHAKOOT_BHANGA_CLASSICAL_NOTES = [
  "Same Moon rashi lord -> cancellation (implemented).",
  "Moon rashi lords mutually friendly -> cancellation (REQUIRED; implemented).",
  "One-way friendship variants exist in some schools; mutual is required here.",
] as const;

/* Re-export nakshatra metadata for consumers. */
export { NAKSHATRAS, NAKSHATRA_LORDS };
