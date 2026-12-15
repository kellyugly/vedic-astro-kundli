/**
 * Daily rashifal by the Vedic transit method (Gochara): each planet's sidereal
 * (Lahiri) sign is counted from the Moon sign. Favourable houses and the Vedha
 * (obstruction) points follow Phaladeepika, chapter 26. Browser-safe.
 *
 * What changes from day to day: the Moon's sign and star, the tithi, the ruler
 * of the weekday (all taken at local sunrise, when the Hindu day begins), and,
 * if the visitor gives a birth star, the Tarabala.
 */

import type { Kundli, SiderealPlanetName } from "./vedic-math.ts";

/** Favourable house from the Moon sign → the house that obstructs it (0: none). */
const GOCHARA: Record<string, Record<number, number>> = {
  Sun: { 3: 9, 6: 12, 10: 4, 11: 5 },
  Moon: { 1: 5, 3: 9, 6: 12, 7: 2, 10: 4, 11: 8 },
  Mars: { 3: 12, 6: 9, 11: 5 },
  Mercury: { 2: 5, 4: 3, 6: 9, 8: 1, 10: 8, 11: 12 },
  Jupiter: { 2: 12, 5: 4, 7: 3, 9: 10, 11: 8 },
  Venus: { 1: 8, 2: 7, 3: 1, 4: 10, 5: 9, 8: 5, 9: 11, 11: 6, 12: 3 },
  Saturn: { 3: 12, 6: 9, 11: 5 },
  Rahu: { 3: 0, 6: 0, 11: 0 },
  Ketu: { 3: 0, 6: 0, 11: 0 },
};

/** Father and son, and Moon with Mercury, do not obstruct each other. */
const NO_VEDHA = [["Sun", "Saturn"], ["Moon", "Mercury"]];

export type Result = "Favourable" | "Obstructed" | "Needs care";

export interface Transit {
  planet: string;
  signIndex: number;
  house: number;
  result: Result;
}

export function gochara(sky: Kundli, rashi: number): Transit[] {
  const houseOf = (planet: SiderealPlanetName) => ((sky.siderealPlanets[planet].signIndex - rashi + 12) % 12) + 1;
  const planets = Object.keys(GOCHARA) as SiderealPlanetName[];
  return planets.map((planet) => {
    const house = houseOf(planet);
    const vedha = GOCHARA[planet][house];
    const blocked = Boolean(vedha) && planets.some(
      (other) => other !== planet && other !== "Rahu" && other !== "Ketu" &&
        !NO_VEDHA.some((pair) => pair.includes(planet) && pair.includes(other)) && houseOf(other) === vedha,
    );
    const result: Result = vedha === undefined ? "Needs care" : blocked ? "Obstructed" : "Favourable";
    return { planet, signIndex: sky.siderealPlanets[planet].signIndex, house, result };
  });
}

/** The day's tone, from the house the Moon passes through (1 to 12). */
export const MOON_DAY = [
  "A comfortable day with good spirits. Look after yourself and begin what matters to you.",
  "Watch spending and words. Keep money matters simple and avoid arguments at home.",
  "Courage and results are with you. A good day for effort, calls and short journeys.",
  "The mind may feel unsettled. Rest, stay close to home and postpone big decisions.",
  "Worries can look bigger than they are. Check details and be patient with children and plans.",
  "You can clear pending work and overcome opposition. Health routines go well.",
  "Pleasant company and partnership. A good day for meetings and time with your partner.",
  "Chandrashtama: go slowly. Avoid risks, new beginnings and heated talk.",
  "Mild delays or restlessness. Prayer, study and elders' advice help.",
  "Work moves well and effort is noticed. Take up the important task.",
  "Gains, friends and good news are favoured. A good day to ask and to receive.",
  "Expenses and tiredness are likely. Keep the day light and sleep well.",
];

/** Ruler of each weekday, Sunday first. */
export const DAY_LORD = ["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn"];
export const DAY_THEME = [
  "Sunday is ruled by the Sun: a day for authority, health habits and dealing with seniors.",
  "Monday is ruled by the Moon: a day for family, feelings and the home.",
  "Tuesday is ruled by Mars: a day of energy, effort and courage; keep your temper.",
  "Wednesday is ruled by Mercury: a day for talking, writing, learning and trade.",
  "Thursday is ruled by Jupiter: a day for study, teachers, advice and good fortune.",
  "Friday is ruled by Venus: a day for love, art, comfort and shopping.",
  "Saturday is ruled by Saturn: a day for duty, patience and serving others.",
];

/** Classes of the 27 stars, by index (Ashwini = 0), and what each suits. */
const NAKSHATRA_CLASS: Record<number, number> = {
  3: 0, 11: 0, 20: 0, 25: 0, // Fixed
  6: 1, 14: 1, 21: 1, 22: 1, 23: 1, // Movable
  1: 2, 9: 2, 10: 2, 19: 2, 24: 2, // Fierce
  4: 3, 13: 3, 16: 3, 26: 3, // Soft
  0: 4, 7: 4, 12: 4, // Light
  5: 5, 8: 5, 17: 5, 18: 5, // Sharp
  2: 6, 15: 6, // Mixed
};
export const STAR_CLASS = [
  ["Fixed star", "A steady star: good for foundations, long-term plans and anything meant to last."],
  ["Moving star", "A moving star: good for travel, shifting, buying vehicles and quick changes."],
  ["Fierce star", "A fierce star: not good for starting new things; good for firm, hard work."],
  ["Soft star", "A gentle star: good for love, friendships, art, music and clothes."],
  ["Light star", "A quick star: good for trade, learning, healing and finishing small tasks."],
  ["Sharp star", "A sharp star: handle with care; avoid new starts and difficult talks."],
  ["Mixed star", "A mixed star: an ordinary day for everyday work."],
] as const;

export const TITHI_CLASS = [
  ["Nanda tithi", "Nanda tithi (joy): good for celebrations and happy plans."],
  ["Bhadra tithi", "Bhadra tithi (growth): good for health matters and steady work."],
  ["Jaya tithi", "Jaya tithi (victory): good for effort, competition and decisions."],
  ["Rikta tithi", "Rikta tithi (empty): not the best day to begin something new."],
  ["Purna tithi", "Purna tithi (full): good for finishing things and for prayer."],
] as const;

export type Rating = "Supportive" | "Mixed" | "Take care";

export type Band = "Excellent" | "Supportive" | "Mixed" | "Take care" | "Difficult";

const AREAS: { title: string; planets: string[]; text: Record<Band, string> }[] = [
  { title: "Work", planets: ["Sun", "Saturn", "Mercury", "Mars"], text: {
    Excellent: "A strong day for work: start the important task and ask for what you deserve.",
    Supportive: "Push important work forward and speak to seniors.",
    Mixed: "Steady effort works better than a bold move.",
    "Take care": "Finish routine tasks and avoid confrontations at work.",
    Difficult: "Keep a low profile at work today. Check everything twice and do not sign or promise in haste." } },
  { title: "Money", planets: ["Jupiter", "Venus", "Mercury"], text: {
    Excellent: "Money matters are well supported: a good day for deals, payments and saving.",
    Supportive: "A good time for planned purchases and following up on payments.",
    Mixed: "Spend with a list and check figures twice.",
    "Take care": "Postpone loans, big spending and speculation.",
    Difficult: "Avoid lending, borrowing and any risky money move today." } },
  { title: "Relationships", planets: ["Venus", "Jupiter"], text: {
    Excellent: "Close ties are warm and open: a lovely day to say what you feel.",
    Supportive: "Warmth comes easily; share your plans and listen.",
    Mixed: "Be clear and gentle so small things stay small.",
    "Take care": "Give space and leave difficult talks for another day.",
    Difficult: "Tempers can flare easily. Listen more, speak less and let the day pass." } },
  { title: "Health", planets: ["Sun", "Mars", "Saturn"], text: {
    Excellent: "Energy and recovery are good: a fine day to exercise and start a healthy habit.",
    Supportive: "Energy is good for exercise and building a habit.",
    Mixed: "Eat on time and do not overstretch.",
    "Take care": "Rest well, drive carefully and do not ignore discomfort.",
    Difficult: "Go easy: rest, eat light, drive with extra care and see a doctor if something bothers you." } },
];

/** The Moon's star is ruled by one of nine planets (the Vimshottari order, repeating); that planet colours the day. */
export const STAR_LORD = ["Ketu", "Venus", "Sun", "Moon", "Mars", "Rahu", "Jupiter", "Saturn", "Mercury"];
export const STAR_LORD_FOCUS: Record<string, string> = {
  Ketu: "The Moon is in a Ketu star: a quiet, inward day. Good for prayer, letting go and finishing old tasks.",
  Venus: "The Moon is in a Venus star: a day for comfort, affection, beauty and good company.",
  Sun: "The Moon is in a Sun star: a confident day. Take the lead and speak to people in authority.",
  Moon: "The Moon is in a Moon star: feelings run high. A good day for family, home and caring for others.",
  Mars: "The Moon is in a Mars star: plenty of energy. Use it for hard work and exercise, and keep your temper.",
  Rahu: "The Moon is in a Rahu star: unusual or unexpected turns are possible. Double-check plans and avoid shortcuts.",
  Jupiter: "The Moon is in a Jupiter star: a wise and generous day. Good for learning, advice and teaching.",
  Saturn: "The Moon is in a Saturn star: slow and serious. Patience and discipline pay off.",
  Mercury: "The Moon is in a Mercury star: a sharp mind. Good for talks, paperwork, study and business.",
};
const BENEFIC = ["Jupiter", "Venus", "Mercury"];

/** Good Tara numbers from the birth star to the day's Moon star. */
const GOOD_TARA = new Set([2, 4, 6, 8, 9]);
const BAD_TARA = new Set([3, 5, 7]);

export interface DayReading {
  moonHouse: number;
  laterMoonHouse: number | null;
  laterSign: number | null;
  moonStar: { index: number; name: string; className: string; text: string };
  tithi: { number: number; className: string; text: string; favourable: boolean };
  dayLord: { planet: string; theme: string; house: number; result: Result };
  tara: { number: number; quality: Rating } | null;
  transits: Transit[];
  areas: { title: string; rating: Rating; text: string; score: number }[];
  starLord: { planet: string; focus: string };
  moonWith: string[];
}

/** `weekday` is 0 for Sunday; `birthStar` is a star index 0–26 or null. */
export function dayReading(morning: Kundli, night: Kundli, rashi: number, weekday: number, birthStar: number | null): DayReading {
  const transits = gochara(morning, rashi);
  const find = (planet: string) => transits.find((t) => t.planet === planet)!;
  const moon = find("Moon");

  const gap = (morning.siderealPlanets.Moon.siderealLongitude - morning.siderealPlanets.Sun.siderealLongitude + 360) % 360;
  const tithiNumber = Math.floor(gap / 12) + 1;
  const tithiClass = TITHI_CLASS[((tithiNumber - 1) % 15) % 5];
  const tithi = { number: tithiNumber, className: tithiClass[0], text: tithiClass[1], favourable: tithiClass[0] !== "Rikta tithi" };

  const star = morning.siderealPlanets.Moon.nakshatraIndex;
  const starClass = STAR_CLASS[NAKSHATRA_CLASS[star]];

  const lord = DAY_LORD[weekday];
  const lordTransit = find(lord);

  let tara: DayReading["tara"] = null;
  if (birthStar !== null) {
    const number = ((((star - birthStar + 27) % 27) % 9) + 1);
    tara = { number, quality: GOOD_TARA.has(number) ? "Supportive" : BAD_TARA.has(number) ? "Take care" : "Mixed" };
  }

  const starLordName = STAR_LORD[star % 9];
  const starLordTransit = find(starLordName);
  // Planets sharing the Moon's sign today: friends lift the day, harsh planets weigh on it.
  const moonSign = morning.siderealPlanets.Moon.signIndex;
  const moonWith = (Object.keys(GOCHARA) as SiderealPlanetName[]).filter((p) => p !== "Moon" && morning.siderealPlanets[p].signIndex === moonSign);
  const company = moonWith.filter((p) => BENEFIC.includes(p)).length >= moonWith.filter((p) => !BENEFIC.includes(p)).length;

  // Each area weighs its own planets, then what changes every day: the Moon (heaviest), the weekday ruler,
  // the Moon star's ruler, the tithi, the star's nature, the Moon's company and, if given, your Tarabala.
  const areas = AREAS.map(({ title, planets, text }) => {
    const items: [boolean, number][] = planets.map((p) => [find(p).result === "Favourable", 1] as [boolean, number]);
    items.push([moon.result === "Favourable", 3]);
    if (lord !== "Moon" && !planets.includes(lord)) items.push([lordTransit.result === "Favourable", 1]);
    if (starLordName !== "Moon" && !planets.includes(starLordName)) items.push([starLordTransit.result === "Favourable", 1]);
    items.push([tithi.favourable, 1]);
    items.push([!["Fierce star", "Sharp star"].includes(starClass[0]), 1]);
    if (moonWith.length > 0) items.push([company, 1]);
    if (tara) items.push([tara.quality !== "Take care", 2]);
    const total = items.reduce((n, [, w]) => n + w, 0);
    const score = Math.round((100 * items.reduce((n, [ok, w]) => n + (ok ? w : 0), 0)) / total);
    const band: Band = score >= 80 ? "Excellent" : score >= 62 ? "Supportive" : score >= 40 ? "Mixed" : score >= 20 ? "Take care" : "Difficult";
    const rating: Rating = score >= 62 ? "Supportive" : score >= 40 ? "Mixed" : "Take care";
    return { title, rating, text: text[band], score };
  });

  const later = night.siderealPlanets.Moon.signIndex;
  const changed = later !== morning.siderealPlanets.Moon.signIndex;
  return {
    moonHouse: moon.house,
    laterMoonHouse: changed ? ((later - rashi + 12) % 12) + 1 : null,
    laterSign: changed ? later : null,
    moonStar: { index: star, name: morning.siderealPlanets.Moon.nakshatra, className: starClass[0], text: starClass[1] },
    tithi,
    dayLord: { planet: lord, theme: DAY_THEME[weekday], house: lordTransit.house, result: lordTransit.result },
    tara,
    transits,
    areas,
    starLord: { planet: starLordName, focus: STAR_LORD_FOCUS[starLordName] },
    moonWith,
  };
}
