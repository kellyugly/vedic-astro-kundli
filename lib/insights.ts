/**
 * Birth chart insights derived from a computed Kundli. Pure and browser-safe.
 * Readings are traditional tendencies written in everyday language.
 */

import { NAKSHATRAS, NAKSHATRA_LORDS, ZODIAC_SIGNS } from "./zodiac.ts";
import { ganaOf, nadiOf, rashiLord, varnaOf, vashyaOf, yoniOf, type PlanetName } from "./gun-milan.ts";
import { calculateNumerology, reduceToSingleDigit } from "./numerology.ts";
import type { Kundli } from "./vedic-math.ts";

/* ---------------- Panchang and basic details ---------------- */

const TITHIS = [
  "Pratipada", "Dwitiya", "Tritiya", "Chaturthi", "Panchami", "Shashthi", "Saptami", "Ashtami",
  "Navami", "Dashami", "Ekadashi", "Dwadashi", "Trayodashi", "Chaturdashi",
];
const YOGAS = [
  "Vishkumbha", "Priti", "Ayushman", "Saubhagya", "Shobhana", "Atiganda", "Sukarma", "Dhriti", "Shula",
  "Ganda", "Vriddhi", "Dhruva", "Vyaghata", "Harshana", "Vajra", "Siddhi", "Vyatipata", "Variyana",
  "Parigha", "Shiva", "Siddha", "Sadhya", "Shubha", "Shukla", "Brahma", "Indra", "Vaidhriti",
];
const MOVING_KARANAS = ["Bava", "Balava", "Kaulava", "Taitila", "Garaja", "Vanija", "Vishti"];
const FIXED_KARANAS = ["Shakuni", "Chatushpada", "Naga"];

export function basicDetails(k: Kundli, birthDate: string | null): [string, string][] {
  const moon = k.siderealPlanets.Moon;
  const sun = k.siderealPlanets.Sun;
  const gap = (moon.siderealLongitude - sun.siderealLongitude + 360) % 360;
  const tithi = Math.floor(gap / 12);
  const half = Math.floor(gap / 6);
  const karana = half === 0 ? "Kimstughna" : half >= 57 ? FIXED_KARANAS[half - 57] : MOVING_KARANAS[(half - 1) % 7];
  const yoga = YOGAS[Math.floor(((moon.siderealLongitude + sun.siderealLongitude) % 360) / (360 / 27))];
  const weekday = birthDate
    ? new Date(`${birthDate}T12:00:00Z`).toLocaleDateString("en-GB", { weekday: "long", timeZone: "UTC" })
    : "—";
  const yoni = yoniOf(moon.nakshatraIndex);
  return [
    ["Calendar weekday", weekday],
    ["Tithi (lunar day)", tithi === 14 ? "Purnima (full moon)" : tithi === 29 ? "Amavasya (new moon)" : `${tithi < 15 ? "Shukla" : "Krishna"} ${TITHIS[tithi % 15]}`],
    ["Yoga", yoga],
    ["Karana", karana],
    ["Lagna (rising sign)", `${k.ascendant.sign} ${degrees(k.ascendant.degreeInSign)}`],
    ["Lagna lord", rashiLord(k.ascendant.signIndex)],
    ["Rashi (Moon sign)", `${moon.sign}, ruled by ${rashiLord(moon.signIndex)}`],
    ["Sun sign (Vedic)", sun.sign],
    ["Nakshatra (birth star)", `${moon.nakshatra}, pada ${moon.pada}, ruled by ${NAKSHATRA_LORDS[moon.nakshatraIndex % 9]}`],
    ["Varna", varnaOf(moon.signIndex)],
    ["Vashya", vashyaOf(moon.signIndex, moon.degreeInSign)],
    ["Yoni", yoni.animal === "Goat" ? "Sheep" : yoni.animal],
    ["Gana", ganaOf(moon.nakshatraIndex)],
    ["Nadi", nadiOf(moon.nakshatraIndex)],
    ["Ayanamsa (Lahiri)", degrees(k.ayanamsa.meanValue)],
  ];
}

export function degrees(value: number): string {
  const total = Math.floor(value * 3600);
  return `${Math.floor(total / 3600)}°${String(Math.floor(total / 60) % 60).padStart(2, "0")}′${String(total % 60).padStart(2, "0")}″`;
}

/* ---------------- Planet strength ---------------- */

const EXALTED: Record<string, number> = { Sun: 0, Moon: 1, Mars: 9, Mercury: 5, Jupiter: 3, Venus: 11, Saturn: 6 };

export function dignity(planet: string, signIndex: number): string {
  if (!(planet in EXALTED)) return "—";
  if (EXALTED[planet] === signIndex) return "Exalted (very strong)";
  if ((EXALTED[planet] + 6) % 12 === signIndex) return "Debilitated (needs support)";
  if (rashiLord(signIndex) === planet) return "Own sign (strong)";
  return "—";
}

export function houseOf(k: Kundli, signIndex: number): number {
  return ((signIndex - k.ascendant.signIndex + 12) % 12) + 1;
}

/* ---------------- Readings ---------------- */

const LAGNA_READING = [
  "Direct, energetic and quick to begin things. You do well when you can lead; patience is the lesson.",
  "Steady, practical and loyal, with a love of comfort and beauty. Stay open to change.",
  "Curious, talkative and adaptable. Your mind needs variety; finishing what you start matters.",
  "Caring, intuitive and protective of home and family. Moods deserve gentle attention.",
  "Warm, proud and generous, with natural presence. Listening makes your leadership stronger.",
  "Observant, helpful and precise. You improve whatever you touch; go easy on self-criticism.",
  "Fair-minded, sociable and fond of harmony. Decide in good time instead of pleasing everyone.",
  "Intense, private and determined. You see beneath the surface; trusting others brings ease.",
  "Optimistic, principled and freedom-loving. Check details before making big promises.",
  "Disciplined, ambitious and patient. Success builds slowly and lasts; make room for joy.",
  "Independent, original and community-minded. You value ideas and friendship; show feelings openly.",
  "Compassionate, imaginative and spiritual. Clear boundaries keep your kindness healthy.",
];

const STAR_READING = [
  "quick, helpful and eager to start", "responsible, intense and able to carry weight", "sharp, honest and purposeful",
  "charming, creative and fond of growth", "searching, gentle and curious", "deep-feeling, analytical and resilient",
  "hopeful, forgiving and able to begin again", "nurturing, dutiful and dependable", "perceptive, strategic and private",
  "dignified, traditional and proud of roots", "sociable, affectionate and creative", "generous, steady and helpful",
  "skilful, clever and practical with your hands", "artistic, bright and detail-loving", "independent, diplomatic and adaptable",
  "goal-driven, competitive and persistent", "devoted, friendly and good at teamwork", "capable, protective and inclined to take charge",
  "truth-seeking, bold and willing to start afresh", "confident, persuasive and optimistic", "principled, patient and lasting in achievement",
  "attentive, learned and a good listener", "energetic, rhythmic and resourceful", "independent, healing and reflective",
  "idealistic, passionate and intense", "wise, calm and compassionate", "kind, imaginative and supportive",
];

const AREA: Record<number, string> = {
  1: "self-reliance and personal effort", 2: "family, speech and savings", 3: "courage, skills and communication",
  4: "home, mother and property", 5: "learning, creativity and children", 6: "service, problem-solving and health routines",
  7: "partnership and dealing with the public", 8: "research, change and shared resources", 9: "higher study, faith, travel and fortune",
  10: "career, reputation and responsibility", 11: "income, networks and fulfilled goals", 12: "foreign places, spending, rest and spirituality",
};

/** The life area of a house, capitalised as the translations expect it. */
export const areaOf = (house: number) => AREA[house][0].toUpperCase() + AREA[house].slice(1);

export interface Reading {
  title: string;
  text: string;
}

export function readings(k: Kundli): Reading[] {
  const lagna = k.ascendant.signIndex;
  const moon = k.siderealPlanets.Moon;
  /** Plain-language sentences first, with the technical terms (house, ruler) explained as they appear. */
  const lordPlacement = (house: number, topic: string) => {
    const sign = (lagna + house - 1) % 12;
    const lord = rashiLord(sign);
    const planet = k.siderealPlanets[lord];
    const at = houseOf(k, planet.signIndex);
    const strength = dignity(lord, planet.signIndex);
    const what = house === 1 ? "your body, health and personality" : AREA[house];
    const parts = [
      `Your ${topic} linked most closely to this area of life: ${AREA[at]}.`,
      `Your ${ordinal(house)} house, the house of ${what}, is in ${ZODIAC_SIGNS[sign]} and is ruled by ${lord}.`,
      at === house
        ? `${lord} is in its own house here, which keeps this area steady and focused.`
        : `${lord} is placed in your ${ordinal(at)} house, the house of ${AREA[at]}.`,
    ];
    if (strength.startsWith("Exalted")) parts.push(`${lord} is exalted (at its strongest) there, which strengthens this.`);
    else if (strength.startsWith("Debilitated")) parts.push(`${lord} is weak there, so this area needs extra effort.`);
    else if (strength.startsWith("Own")) parts.push(`${lord} is in its own sign, which strengthens this.`);
    if ([6, 8, 12].includes(at) && at !== house) parts.push(`${lord} is placed in a harder house, so results here need extra patience.`);
    return parts.join(" ");
  };
  return [
    { title: "Personality (rising sign)", text: LAGNA_READING[lagna] },
    { title: `Inner nature (${NAKSHATRAS[moon.nakshatraIndex]} birth star)`, text: `People born under this star tend to be ${STAR_READING[moon.nakshatraIndex]}.` },
    { title: "Career grows through", text: lordPlacement(10, "career is") },
    { title: "Savings grow through", text: lordPlacement(2, "savings are") },
    { title: "Income comes through", text: lordPlacement(11, "income is") },
    { title: "Partnership is shaped by", text: lordPlacement(7, "marriage and partnerships are") },
    { title: "Learning and children connect with", text: lordPlacement(5, "studies and children are") },
    { title: "Health habits connect with", text: `${lordPlacement(1, "health habits are")} Treat this as a prompt for good habits, never as a diagnosis.` },
  ];
}

function ordinal(n: number): string {
  return `${n}${n === 1 ? "st" : n === 2 ? "nd" : n === 3 ? "rd" : "th"}`;
}

/* ---------------- Gemstones, metals, colours ---------------- */

interface PlanetRemedy {
  gem: string;
  metal: string;
  colour: string;
  finger: string;
  day: string;
  mantra: string;
}

export const PLANET_REMEDY: Record<string, PlanetRemedy> = {
  Sun: { gem: "Ruby", metal: "Gold", colour: "Orange, deep red", finger: "Ring finger", day: "Sunday", mantra: "Om Suryaya Namah" },
  Moon: { gem: "Pearl", metal: "Silver", colour: "White, cream", finger: "Little finger", day: "Monday", mantra: "Om Chandraya Namah" },
  Mars: { gem: "Red coral", metal: "Copper or gold", colour: "Red", finger: "Ring finger", day: "Tuesday", mantra: "Om Mangalaya Namah" },
  Mercury: { gem: "Emerald", metal: "Gold", colour: "Green", finger: "Little finger", day: "Wednesday", mantra: "Om Budhaya Namah" },
  Jupiter: { gem: "Yellow sapphire", metal: "Gold", colour: "Yellow", finger: "Index finger", day: "Thursday", mantra: "Om Gurave Namah" },
  Venus: { gem: "Diamond or white sapphire", metal: "Silver or platinum", colour: "White, pastel pink", finger: "Middle finger", day: "Friday", mantra: "Om Shukraya Namah" },
  Saturn: { gem: "Blue sapphire (trial first)", metal: "Silver or iron", colour: "Dark blue, black", finger: "Middle finger", day: "Saturday", mantra: "Om Shanaischaraya Namah" },
  Rahu: { gem: "Hessonite (gomed)", metal: "Silver", colour: "Smoky grey", finger: "Middle finger", day: "Saturday", mantra: "Om Rahave Namah" },
  Ketu: { gem: "Cat's eye", metal: "Silver", colour: "Grey, brown", finger: "Little finger", day: "Tuesday", mantra: "Om Ketave Namah" },
};

/** Rulers of the 1st, 5th and 9th houses: the usual supportive planets for a Lagna. */
export function gemstones(k: Kundli): (PlanetRemedy & { purpose: string; planet: PlanetName })[] {
  return ([[1, "Life stone: health and confidence"], [5, "Benefit stone: learning and creativity"], [9, "Fortune stone: luck and guidance"]] as const).map(
    ([house, purpose]) => {
      const planet = rashiLord((k.ascendant.signIndex + house - 1) % 12);
      return { purpose, planet, ...PLANET_REMEDY[planet] };
    },
  );
}

/* ---------------- Vimshottari Dasha ---------------- */

const DASHA_YEARS = [7, 20, 6, 10, 7, 18, 16, 19, 17];
const YEAR_MS = 365.25 * 86_400_000;

export interface DashaPeriod {
  lord: string;
  start: string;
  end: string;
  current: boolean;
  sub: { lord: string; start: string; end: string; current: boolean }[];
}

export function vimshottari(k: Kundli, now: number): DashaPeriod[] {
  const star = k.moonNakshatra;
  const first = star.index % 9;
  let start = k.timestamp - star.fractionInNakshatra * DASHA_YEARS[first] * YEAR_MS;
  const iso = (ms: number) => new Date(ms).toISOString().slice(0, 10);
  const span = (lord: string, from: number, to: number) => ({
    lord,
    start: iso(Math.max(from, k.timestamp)),
    end: iso(to),
    current: now >= from && now < to,
  });
  return DASHA_YEARS.map((_, i) => {
    const m = (first + i) % 9;
    const end = start + DASHA_YEARS[m] * YEAR_MS;
    let subStart = start;
    const sub = DASHA_YEARS.map((__, j) => {
      const a = (m + j) % 9;
      const from = subStart;
      subStart += (DASHA_YEARS[m] * DASHA_YEARS[a] * YEAR_MS) / 120;
      return { ...span(NAKSHATRA_LORDS[a], from, subStart), ends: subStart };
    }).filter((s) => s.ends > k.timestamp);
    const period = { ...span(NAKSHATRA_LORDS[m], start, end), sub };
    start = end;
    return period;
  });
}

/* ---------------- Kaal Sarp ---------------- */

/** All seven visible planets on one side of the Rahu-Ketu axis. */
export function hasKaalSarp(k: Kundli): boolean {
  const rahu = k.siderealPlanets.Rahu.siderealLongitude;
  const sides = (["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn"] as const).map(
    (p) => (k.siderealPlanets[p].siderealLongitude - rahu + 360) % 360 < 180,
  );
  return sides.every((s) => s === sides[0]);
}

/* ---------------- Numerology ---------------- */

const NUMBER_PROFILE: Record<number, { nature: string; friends: number[] }> = {
  1: { nature: "independent, ambitious and a natural starter", friends: [1, 2, 3, 9] },
  2: { nature: "gentle, intuitive and cooperative", friends: [1, 2, 3, 5] },
  3: { nature: "expressive, wise and optimistic", friends: [1, 2, 3, 9] },
  4: { nature: "unconventional, hardworking and inventive", friends: [1, 5, 6, 7] },
  5: { nature: "quick, adaptable and communicative", friends: [1, 4, 5, 6] },
  6: { nature: "loving, artistic and family-centred", friends: [4, 5, 6, 8] },
  7: { nature: "reflective, spiritual and analytical", friends: [1, 4, 5, 6] },
  8: { nature: "patient, serious and enduring", friends: [4, 5, 6, 8] },
  9: { nature: "courageous, energetic and protective", friends: [1, 2, 3, 9] },
};

/** Chaldean letter values, A..Z. */
const CHALDEAN = [1, 2, 3, 4, 5, 8, 3, 5, 1, 1, 2, 3, 4, 5, 7, 8, 1, 2, 3, 4, 6, 6, 6, 5, 1, 7];

export function numerologyProfile(birthDate: string, name: string) {
  const base = calculateNumerology(birthDate);
  const letters = name.toUpperCase().replace(/[^A-Z]/g, "");
  const total = [...letters].reduce((sum, c) => sum + CHALDEAN[c.charCodeAt(0) - 65], 0);
  const entry = (label: string, number: number, planet: string) => ({
    label,
    number,
    planet,
    ...NUMBER_PROFILE[number],
    colour: PLANET_REMEDY[planet].colour,
    day: PLANET_REMEDY[planet].day,
    gem: PLANET_REMEDY[planet].gem,
  });
  const planetFor = ["Sun", "Moon", "Jupiter", "Rahu", "Mercury", "Venus", "Ketu", "Saturn", "Mars"];
  const nameNumber = total ? reduceToSingleDigit(total) : null;
  return [
    entry("Mulank (psychic number: how you are)", base.mulank, base.mulankPlanet),
    entry("Bhagyank (destiny number: your path)", base.bhagyank, base.bhagyankPlanet),
    ...(nameNumber ? [entry("Name number (how the world meets you)", nameNumber, planetFor[nameNumber - 1])] : []),
  ];
}

export function numberHarmony(a: number, b: number): string {
  const ab = NUMBER_PROFILE[a].friends.includes(b);
  const ba = NUMBER_PROFILE[b].friends.includes(a);
  return ab && ba ? "Friendly" : ab || ba ? "Mixed" : "Needs understanding";
}
