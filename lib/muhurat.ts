/**
 * Muhurat rules for choosing a day, from the Panchang at sunrise: tithi, weekday, nakshatra,
 * yoga, karana and the Sun's sign. Pure and browser-safe. Simple, widely used rules; a pandit
 * adds the couple's or family's own charts on top.
 */

export type Purpose = "wedding" | "griha-pravesh" | "vehicle";
export const PURPOSES: Purpose[] = ["wedding", "griha-pravesh", "vehicle"];

/** Nakshatra indexes (0 = Ashwini) that suit each purpose. */
const STARS: Record<Purpose, number[]> = {
  wedding: [3, 4, 9, 11, 12, 14, 16, 18, 20, 25, 26], // Rohini, Mrigashira, Magha, Uttara Phalguni, Hasta, Swati, Anuradha, Mula, Uttara Ashadha, Uttara Bhadrapada, Revati
  "griha-pravesh": [3, 4, 7, 11, 16, 20, 22, 23, 25, 26], // Rohini, Mrigashira, Pushya, Uttara Phalguni, Anuradha, Uttara Ashadha, Dhanishta, Shatabhisha, Uttara Bhadrapada, Revati
  vehicle: [0, 3, 4, 6, 7, 12, 13, 14, 16, 21, 22, 26], // Ashwini, Rohini, Mrigashira, Punarvasu, Pushya, Hasta, Chitra, Swati, Anuradha, Shravana, Dhanishta, Revati
};
/** Monday, Wednesday, Thursday, Friday. */
const WEEKDAYS = [1, 3, 4, 5];
/** Rikta (4, 9, 14), Ashtami and Amavasya, in both fortnights. */
const BAD_TITHI = new Set([4, 8, 9, 14, 19, 23, 24, 29, 30]);
/** Vishkumbha, Atiganda, Shula, Ganda, Vyaghata, Vajra, Vyatipata, Parigha, Vaidhriti. */
const BAD_YOGA = new Set([0, 5, 8, 9, 12, 14, 16, 18, 26]);

export interface SunriseSky {
  weekday: number;
  sunLongitude: number;
  moonLongitude: number;
}

/** Tithi 1..30 from the Moon-Sun gap. */
export const tithiOf = (s: SunriseSky) => Math.floor((((s.moonLongitude - s.sunLongitude) % 360) + 360) % 360 / 12) + 1;
export const nakshatraOf = (s: SunriseSky) => Math.floor(s.moonLongitude / (360 / 27)) % 27;
export const yogaOf = (s: SunriseSky) => Math.floor((((s.moonLongitude + s.sunLongitude) % 360) / (360 / 27))) % 27;

/** Vishti (Bhadra) karana: the 7th of the repeating seven, in the first 56 half-tithis. */
export function isVishti(s: SunriseSky): boolean {
  const half = Math.floor((((s.moonLongitude - s.sunLongitude) % 360) + 360) % 360 / 6);
  return half >= 1 && half <= 56 && (half - 1) % 7 === 6;
}

/** Why a day does not work, or an empty list when it does. */
export function problems(purpose: Purpose, s: SunriseSky): string[] {
  const out: string[] = [];
  const sunSign = Math.floor(s.sunLongitude / 30);
  if (!WEEKDAYS.includes(s.weekday)) out.push("weekday");
  if (BAD_TITHI.has(tithiOf(s))) out.push("tithi");
  if (!STARS[purpose].includes(nakshatraOf(s))) out.push("nakshatra");
  if (BAD_YOGA.has(yogaOf(s))) out.push("yoga");
  if (isVishti(s)) out.push("karana");
  if (purpose !== "vehicle") {
    if (sunSign === 8 || sunSign === 11) out.push("kharmas");
    if (s.sunLongitude >= 100 && s.sunLongitude < 215) out.push("chaturmas");
  }
  return out;
}

export const TITHI_NAMES = [
  "Pratipada", "Dwitiya", "Tritiya", "Chaturthi", "Panchami", "Shashthi", "Saptami", "Ashtami",
  "Navami", "Dashami", "Ekadashi", "Dwadashi", "Trayodashi", "Chaturdashi",
];
export const tithiName = (n: number) => (n === 15 ? "Purnima (full moon)" : n === 30 ? "Amavasya (new moon)" : `${n < 15 ? "Shukla" : "Krishna"} ${TITHI_NAMES[(n - 1) % 15]}`);
