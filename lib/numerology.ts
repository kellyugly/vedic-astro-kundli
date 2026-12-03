/**
 * lib/numerology.ts
 * ---------------------------------------------------------------------------
 * Classical Vedic numerology from the date of birth.
 *
 *   - Mulank (Psychic / Root / Birth number):
 *       Sum of the digits of the birth DAY (day-of-month), reduced to a
 *       single digit 1..9. Reflects innate temperament — "the self".
 *
 *   - Bhagyank (Destiny / Life-Path number):
 *       Sum of ALL digits of the full birth date (DD + MM + YYYY), reduced
 *       to a single digit 1..9. Reflects life purpose / destiny — the path.
 *
 * Vedic tradition reduces fully to a single digit (1..9); master-number
 * retention (11/22/33) is a Western/Pythagorean convention and is NOT
 * applied here. The raw, unreduced digit sums are returned alongside for
 * transparency.
 *
 * Inputs accepted:
 *   - ISO-ish string "YYYY-MM-DD" (a time suffix is ignored; "T" or " " ok)
 *   - Date instance (calendar fields read in UTC to avoid TZ drift)
 *   - explicit { year, month, day } parts (month 1..12, day 1..31)
 * ---------------------------------------------------------------------------
 */

/** Accepted birth-date inputs. */
export type BirthDateInput =
  | string
  | Date
  | { year: number; month: number; day: number };

/** A plain calendar date. */
export interface CalendarDate {
  /** Full year, e.g. 1990. */
  year: number;
  /** Month, 1..12. */
  month: number;
  /** Day of month, 1..31. */
  day: number;
}

/** Result of {@link calculateNumerology}. */
export interface NumerologyResult {
  /** Mulank — Psychic number (day digit sum reduced), 1..9. */
  mulank: number;
  /** Bhagyank — Destiny number (full-date digit sum reduced), 1..9. */
  bhagyank: number;
  /** Unreduced digit sum of the day-of-month. */
  mulankSum: number;
  /** Unreduced digit sum of DD + MM + YYYY. */
  bhagyankSum: number;
  /** Human-readable name for the Mulank number. */
  mulankName: string;
  /** Human-readable name for the Bhagyank number. */
  bhagyankName: string;
  /** Classical ruling planet for the Mulank number. */
  mulankPlanet: string;
  /** Classical ruling planet for the Bhagyank number. */
  bhagyankPlanet: string;
}

/* ---------------------------------------------------------------------------
 * Numerology number meanings (classical Vedic planetary rulership)
 * ------------------------------------------------------------------------- */

export interface NumberMeaning {
  /** 1..9. */
  number: number;
  /** Common name. */
  name: string;
  /** Classical Vedic ruling planet (graha). */
  planet: string;
  /** One-line keynote. */
  keyword: string;
}

/** Meaning table for numbers 1..9 (index = number - 1). */
export const NUMBER_MEANINGS: readonly NumberMeaning[] = [
  { number: 1, name: "Sun", planet: "Sun", keyword: "Leadership, vitality, self" },
  { number: 2, name: "Moon", planet: "Moon", keyword: "Sensitivity, intuition, nurture" },
  { number: 3, name: "Jupiter", planet: "Jupiter", keyword: "Wisdom, growth, expression" },
  { number: 4, name: "Rahu", planet: "Rahu", keyword: "Drive, disruption, ambition" },
  { number: 5, name: "Mercury", planet: "Mercury", keyword: "Communication, wit, change" },
  { number: 6, name: "Venus", planet: "Venus", keyword: "Harmony, beauty, love" },
  { number: 7, name: "Ketu", planet: "Ketu", keyword: "Insight, spirituality, release" },
  { number: 8, name: "Saturn", planet: "Saturn", keyword: "Discipline, karma, endurance" },
  { number: 9, name: "Mars", planet: "Mars", keyword: "Courage, energy, action" },
] as const;

/** Safe lookup of a number's meaning; clamps to 1..9. */
export function numberMeaning(value: number): NumberMeaning {
  const n = clampNumber(value);
  return NUMBER_MEANINGS[n - 1];
}

/* ---------------------------------------------------------------------------
 * Core digit math
 * ------------------------------------------------------------------------- */

/**
 * Sum of decimal digits in a number or string. Non-digit characters
 * (signs, separators, letters) are ignored. Returns 0 when no digits.
 */
export function digitSum(input: string | number): number {
  const s =
    typeof input === "number"
      ? Number.isFinite(input)
        ? String(Math.trunc(Math.abs(input)))
        : ""
      : String(input);
  let sum = 0;
  for (let i = 0; i < s.length; i++) {
    const code = s.charCodeAt(i);
    if (code >= 48 && code <= 57) sum += code - 48;
  }
  return sum;
}

/**
 * Repeatedly sum digits until a single digit remains.
 * Result is 1..9 for any positive integer; 0 maps to 0.
 */
export function reduceToSingleDigit(value: number): number {
  if (!Number.isFinite(value)) {
    throw new TypeError(`reduceToSingleDigit: expected a finite number, got ${value}`);
  }
  let n = Math.trunc(Math.abs(value));
  if (n === 0) return 0;
  while (n >= 10) n = digitSum(n);
  return n;
}

/** Clamp/reduce an already-small number into 1..9 (0/NaN -> 1). */
function clampNumber(value: number): number {
  if (!Number.isFinite(value)) return 1;
  const r = reduceToSingleDigit(value);
  return r === 0 ? 1 : r;
}

/* ---------------------------------------------------------------------------
 * Calendar date parsing
 * ------------------------------------------------------------------------- */

const ISO_DATE_RE = /(\d{4})-(\d{1,2})-(\d{1,2})/;

function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

function daysInMonth(year: number, month: number): number {
  const lengths = [31, isLeapYear(year) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  return lengths[month - 1] ?? 0;
}

/** Validate a parsed calendar date; throws RangeError on invalid values. */
function assertValidDate({ year, month, day }: CalendarDate): void {
  if (!Number.isInteger(year) || year < 1) throw new RangeError(`Invalid year: ${year}`);
  if (!Number.isInteger(month) || month < 1 || month > 12) throw new RangeError(`Invalid month: ${month}`);
  if (!Number.isInteger(day) || day < 1 || day > daysInMonth(year, month)) {
    throw new RangeError(`Invalid day ${day} for ${year}-${String(month).padStart(2, "0")}`);
  }
}

/** Parse a birth-date input into plain calendar parts. */
export function parseBirthDate(input: BirthDateInput): CalendarDate {
  if (input instanceof Date) {
    if (Number.isNaN(input.getTime())) throw new TypeError("Invalid Date for birth date.");
    // Read UTC fields to avoid local-timezone day drift.
    const date: CalendarDate = {
      year: input.getUTCFullYear(),
      month: input.getUTCMonth() + 1,
      day: input.getUTCDate(),
    };
    assertValidDate(date);
    return date;
  }

  if (typeof input === "string") {
    const s = input.trim();
    const m = s.match(ISO_DATE_RE);
    if (!m) {
      throw new TypeError(
        `Could not parse birth date "${input}". Expected "YYYY-MM-DD" (a time suffix is allowed).`,
      );
    }
    const date: CalendarDate = {
      year: parseInt(m[1], 10),
      month: parseInt(m[2], 10),
      day: parseInt(m[3], 10),
    };
    assertValidDate(date);
    return date;
  }

  if (input && typeof input === "object") {
    const date: CalendarDate = {
      year: Number((input as CalendarDate).year),
      month: Number((input as CalendarDate).month),
      day: Number((input as CalendarDate).day),
    };
    assertValidDate(date);
    return date;
  }

  throw new TypeError(`Unsupported birth-date type: ${typeof input}`);
}

/** Zero-padded 2-digit string. */
function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

/* ---------------------------------------------------------------------------
 * Mulank & Bhagyank
 * ------------------------------------------------------------------------- */

/**
 * Mulank (Psychic number): digit-sum of the day-of-month reduced to 1..9.
 * e.g. born on the 29th -> 2+9=11 -> 1+1=2.
 */
export function calculateMulank(date: BirthDateInput): number {
  const { day } = parseBirthDate(date);
  return reduceToSingleDigit(digitSum(day));
}

/**
 * Bhagyank (Destiny number): digit-sum of EVERY digit in DD + MM + YYYY,
 * reduced to 1..9. e.g. 1990-05-15 -> 1+9+9+0+0+5+1+5=30 -> 3.
 */
export function calculateBhagyank(date: BirthDateInput): number {
  const { year, month, day } = parseBirthDate(date);
  const total =
    digitSum(pad2(day)) + digitSum(pad2(month)) + digitSum(String(year));
  return reduceToSingleDigit(total);
}

/** Unreduced digit sums (Mulank raw + Bhagyank raw). */
export function rawDigitSums(date: BirthDateInput): { mulankSum: number; bhagyankSum: number } {
  const { year, month, day } = parseBirthDate(date);
  return {
    mulankSum: digitSum(day),
    bhagyankSum:
      digitSum(pad2(day)) + digitSum(pad2(month)) + digitSum(String(year)),
  };
}

/** Full numerology breakdown for a birth date. */
export function calculateNumerology(date: BirthDateInput): NumerologyResult {
  const mulank = calculateMulank(date);
  const bhagyank = calculateBhagyank(date);
  const { mulankSum, bhagyankSum } = rawDigitSums(date);
  const mulankInfo = numberMeaning(mulank);
  const bhagyankInfo = numberMeaning(bhagyank);
  return {
    mulank,
    bhagyank,
    mulankSum,
    bhagyankSum,
    mulankName: mulankInfo.name,
    bhagyankName: bhagyankInfo.name,
    mulankPlanet: mulankInfo.planet,
    bhagyankPlanet: bhagyankInfo.planet,
  };
}

export default calculateNumerology;
