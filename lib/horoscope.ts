/**
 * Daily rashifal by the Vedic transit method (Gochara): each planet's sidereal
 * (Lahiri) sign is counted from the Moon sign. Favourable houses and the Vedha
 * (obstruction) points follow Phaladeepika, chapter 26. Browser-safe.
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

export type Rating = "Supportive" | "Mixed" | "Take care";

const AREAS: { title: string; planets: string[]; text: Record<Rating, string> }[] = [
  { title: "Work", planets: ["Sun", "Saturn", "Mercury", "Mars"], text: {
    Supportive: "Push important work forward and speak to seniors.",
    Mixed: "Steady effort works better than a bold move.",
    "Take care": "Finish routine tasks and avoid confrontations at work." } },
  { title: "Money", planets: ["Jupiter", "Venus", "Mercury"], text: {
    Supportive: "A good time for planned purchases and following up on payments.",
    Mixed: "Spend with a list and check figures twice.",
    "Take care": "Postpone loans, big spending and speculation." } },
  { title: "Relationships", planets: ["Venus", "Moon", "Jupiter"], text: {
    Supportive: "Warmth comes easily; share your plans and listen.",
    Mixed: "Be clear and gentle so small things stay small.",
    "Take care": "Give space and leave difficult talks for another day." } },
  { title: "Health", planets: ["Sun", "Mars", "Saturn", "Moon"], text: {
    Supportive: "Energy is good for exercise and building a habit.",
    Mixed: "Eat on time and do not overstretch.",
    "Take care": "Rest well, drive carefully and do not ignore discomfort." } },
];

export function dayAreas(transits: Transit[]): { title: string; rating: Rating; text: string }[] {
  return AREAS.map(({ title, planets, text }) => {
    const share = planets.filter((p) => transits.find((t) => t.planet === p)?.result === "Favourable").length / planets.length;
    const rating: Rating = share >= 0.6 ? "Supportive" : share >= 0.3 ? "Mixed" : "Take care";
    return { title, rating, text: text[rating] };
  });
}
