/**
 * Detailed numerology with the arithmetic shown. Date numbers add digits down to
 * 1–9; name numbers use the Chaldean letter values. Browser-safe.
 */

/** Chaldean letter values, A..Z. */
const CHALDEAN = [1, 2, 3, 4, 5, 8, 3, 5, 1, 1, 2, 3, 4, 5, 7, 8, 1, 2, 3, 4, 6, 6, 6, 5, 1, 7];

export interface Sum {
  /** The working, e.g. "1+9+9+2 = 21 → 2+1 = 3". */
  steps: string;
  value: number;
}

/** Add the numbers, then keep adding digits until one digit is left. */
export function addDown(parts: number[]): Sum {
  let total = parts.reduce((a, b) => a + b, 0);
  let steps = parts.length > 1 ? `${parts.join("+")} = ${total}` : `${total}`;
  while (total > 9) {
    const digits = String(total).split("").map(Number);
    total = digits.reduce((a, b) => a + b, 0);
    steps += ` → ${digits.join("+")} = ${total}`;
  }
  return { steps, value: total };
}

const digitsOf = (text: string) => text.replace(/\D/g, "").split("").map(Number);

export interface Letter {
  letter: string;
  value: number;
}

export function nameLetters(name: string): Letter[] {
  return [...name.toUpperCase()]
    .filter((c) => c >= "A" && c <= "Z")
    .map((letter) => ({ letter, value: CHALDEAN[letter.charCodeAt(0) - 65] }));
}

/** Lo Shu square, read row by row. */
export const LO_SHU = [4, 9, 2, 3, 5, 7, 8, 1, 6];

/** `date` and `today` are "YYYY-MM-DD". */
export function numerologyReport(date: string, name: string, today: string) {
  const [, month, day] = date.split("-");
  const [year, thisMonth, thisDay] = today.split("-");
  const letters = nameLetters(name);
  const values = (list: Letter[]) => (list.length ? addDown(list.map((l) => l.value)) : null);
  const vowel = (l: Letter) => "AEIOU".includes(l.letter);

  const personalYear = addDown([...digitsOf(day), ...digitsOf(month), ...digitsOf(year)]);
  const personalMonth = addDown([personalYear.value, ...digitsOf(thisMonth)]);
  const personalDay = addDown([personalMonth.value, ...digitsOf(thisDay)]);
  const dob = digitsOf(date);

  return {
    mulank: addDown(digitsOf(day)),
    bhagyank: addDown(dob),
    letters,
    nameNumber: values(letters),
    soul: values(letters.filter(vowel)),
    personality: values(letters.filter((l) => !vowel(l))),
    grid: LO_SHU.map((n) => ({ number: n, count: dob.filter((d) => d === n).length })),
    year,
    personalYear,
    personalMonth,
    personalDay,
    /** The personal year of this and the following eight calendar years. */
    cycle: Array.from({ length: 9 }, (_, i) => {
      const y = Number(year) + i;
      return { year: y, value: addDown([...digitsOf(day), ...digitsOf(month), ...digitsOf(String(y))]).value };
    }),
  };
}
