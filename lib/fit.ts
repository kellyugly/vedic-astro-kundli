/**
 * Structural fit beyond the 36 Gunas: how well each chart supports marriage (7th house, Venus,
 * the spouse indicator, the Navamsa), how the two charts relate, and when both are in a period
 * that favours marriage. Every factor states the rule it used. Browser-safe.
 */

import { dignity, houseOf, vimshottari } from "./insights.ts";
import { ashtakavarga, type AvPlanet } from "./ashtakavarga.ts";
import { naturalRelation, rashiLord } from "./gun-milan.ts";
import { weaknessCancelled, type Line } from "./chart-insights.ts";
import { karmicLinks, partnershipLinks } from "./connection.ts";
import type { Kundli, SiderealPlanetName } from "./vedic-math.ts";

export type Tone = "support" | "neutral" | "care";
export type FitVerdict = "Strong fit" | "Good fit" | "Mixed fit" | "Needs care";

export interface Factor {
  title: string;
  titleValues?: Record<string, string | number>;
  tone: Tone;
  lines: Line[];
}

export interface Fit {
  verdict: FitVerdict;
  support: number;
  neutral: number;
  care: number;
  factors: Factor[];
  /** Periods (ISO dates) when both charts are in a marriage-supporting period. */
  windows: { from: string; to: string }[];
}

const SEVEN: SiderealPlanetName[] = ["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn"];
const ALL: SiderealPlanetName[] = [...SEVEN, "Rahu", "Ketu"];
const GOOD_HOUSES = [1, 4, 5, 7, 9, 10, 11];
const HARD_HOUSES = [6, 8, 12];
const BENEFICS: SiderealPlanetName[] = ["Jupiter", "Venus", "Mercury"];
const MALEFICS: SiderealPlanetName[] = ["Saturn", "Mars", "Rahu", "Ketu", "Sun"];

const strong = (d: string) => d.startsWith("Exalted") || d.startsWith("Own");
const weak = (d: string) => d.startsWith("Debilitated");
const toneOf = (points: number, up = 2): Tone => (points >= up ? "support" : points <= -up ? "care" : "neutral");
const AV_NAMES = ["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn"];
const NOTHING: Line = { text: "Nothing stands out for or against here." };

/** The planets whose periods favour marriage: rulers of the 2nd, 7th and 11th, Venus, Jupiter and planets in the 7th. */
function marriagePlanets(k: Kundli, timeKnown: boolean): string[] {
  const set = new Set<string>(["Venus", "Jupiter"]);
  if (timeKnown) {
    for (const house of [2, 7, 11]) set.add(rashiLord((k.ascendant.signIndex + house - 1) % 12));
    const sign7 = (k.ascendant.signIndex + 6) % 12;
    ALL.filter((p) => k.siderealPlanets[p].signIndex === sign7).forEach((p) => set.add(p));
  }
  return [...set];
}

function windowsOf(k: Kundli, timeKnown: boolean, now: number, until: string): { from: string; to: string }[] {
  const planets = marriagePlanets(k, timeKnown);
  const today = new Date(now).toISOString().slice(0, 10);
  const out: { from: string; to: string }[] = [];
  for (const main of vimshottari(k, now)) {
    if (!planets.includes(main.lord) || main.end < today || main.start > until) continue;
    for (const sub of main.sub) {
      if (planets.includes(sub.lord) && sub.end >= today && sub.start <= until) out.push({ from: sub.start < today ? today : sub.start, to: sub.end });
    }
  }
  return out;
}

function personFactors(k: Kundli, name: string, timeKnown: boolean): Factor[] {
  const p = k.siderealPlanets;
  const d9 = (planet: SiderealPlanetName) => p[planet].navamsa.d9SignIndex;
  const factors: Factor[] = [];
  const v = { n: name };
  const av = ashtakavarga(k);
  /** Standard Ashtakavarga reading: a planet with 5 or more of 8 points in its sign is strong, 2 or fewer is weak. */
  const bindus = (planet: AvPlanet, lines: Line[]) => {
    const n = av.bhinna[planet][p[planet].signIndex];
    if (n >= 5) { lines.push({ text: "{p} holds {n} of 8 Ashtakavarga points in its sign: strong.", values: { p: planet, n } }); return 1; }
    if (n <= 2) { lines.push({ text: "{p} holds {n} of 8 Ashtakavarga points in its sign: weak.", values: { p: planet, n } }); return -1; }
    return 0;
  };

  /* 1. The 7th house */
  if (timeKnown) {
    const sign7 = (k.ascendant.signIndex + 6) % 12;
    const lord = rashiLord(sign7) as SiderealPlanetName;
    const lordHouse = houseOf(k, p[lord].signIndex);
    const inside = ALL.filter((x) => p[x].signIndex === sign7);
    const lines: Line[] = [];
    let points = 0;
    const d = dignity(lord, p[lord].signIndex);
    if (strong(d) || (weak(d) && !weaknessCancelled(k, lord))) { lines.push({ text: "The 7th lord {l} is {d}.", values: { l: lord, d } }); points += strong(d) ? 2 : -2; }
    if (GOOD_HOUSES.includes(lordHouse)) { lines.push({ text: "The 7th lord {l} is in house {h}, a supportive place.", values: { l: lord, h: lordHouse } }); points += 1; }
    if (HARD_HOUSES.includes(lordHouse)) { lines.push({ text: "The 7th lord {l} is in house {h}, a harder place.", values: { l: lord, h: lordHouse } }); points -= 1; }
    let occupants = 0;
    for (const x of inside) {
      if (BENEFICS.includes(x)) { lines.push({ text: "{p} sits in the 7th house, a supportive presence.", values: { p: x } }); occupants = Math.min(occupants + 1, 2); }
      if (MALEFICS.includes(x)) { lines.push({ text: "{p} sits in the 7th house and adds strain.", values: { p: x } }); occupants = Math.max(occupants - 1, -2); }
    }
    points += occupants;
    const at = (x: SiderealPlanetName) => houseOf(k, p[x].signIndex);
    if ([1, 3, 11].includes(at("Jupiter"))) { lines.push({ text: "Jupiter looks at the 7th house and protects it." }); points += 1; }
    if ([5, 1, 10].includes(at("Saturn")) || [4, 1, 12].includes(at("Mars"))) { lines.push({ text: "Saturn or Mars looks at the 7th house and adds pressure." }); points -= 1; }
    // Sarva Ashtakavarga: the 7th house holds 28 points on average.
    const sarva = av.sarva[sign7];
    if (sarva >= 30) { lines.push({ text: "The 7th house holds {n} Ashtakavarga points (the average is 28): strong support.", values: { n: sarva } }); points += 1; }
    if (sarva <= 24) { lines.push({ text: "The 7th house holds {n} Ashtakavarga points (the average is 28): little support.", values: { n: sarva } }); points -= 1; }
    if ((AV_NAMES as string[]).includes(lord)) points += bindus(lord as AvPlanet, lines);
    factors.push({ title: "{n}: the 7th house of marriage", titleValues: v, tone: toneOf(points), lines: lines.length ? lines : [NOTHING] });
  }

  /* 2. Venus */
  {
    const lines: Line[] = [];
    let points = 0;
    const d = dignity("Venus", p.Venus.signIndex);
    if (strong(d) || (weak(d) && !(timeKnown && weaknessCancelled(k, "Venus")))) { lines.push({ text: "{p} is {d}.", values: { p: "Venus", d } }); points += strong(d) ? 1 : -1; }
    if (timeKnown && HARD_HOUSES.includes(houseOf(k, p.Venus.signIndex))) { lines.push({ text: "{p} is in house {h}, a harder place.", values: { p: "Venus", h: houseOf(k, p.Venus.signIndex) } }); points -= 1; }
    for (const x of ALL) {
      if (x === "Venus" || p[x].signIndex !== p.Venus.signIndex) continue;
      if (["Saturn", "Rahu", "Ketu", "Mars"].includes(x)) { lines.push({ text: "Venus is with {p}, which adds strain.", values: { p: x } }); points -= 1; }
      if (x === "Jupiter" || x === "Mercury") { lines.push({ text: "Venus is with {p}, which supports it.", values: { p: x } }); points += 1; }
    }
    points += bindus("Venus", lines);
    factors.push({ title: "{n}: Venus, the planet of love", titleValues: v, tone: toneOf(points, 1), lines: lines.length ? lines : [NOTHING] });
  }

  /* 3. The spouse indicator */
  if (timeKnown) {
    const dk = [...SEVEN].sort((a, b) => p[a].degreeInSign - p[b].degreeInSign)[0];
    const lines: Line[] = [];
    let points = 0;
    const d = dignity(dk, p[dk].signIndex);
    if (strong(d) || (weak(d) && !weaknessCancelled(k, dk))) { lines.push({ text: "{p}, the spouse indicator, is {d}.", values: { p: dk, d } }); points += strong(d) ? 1 : -1; }
    if (HARD_HOUSES.includes(houseOf(k, p[dk].signIndex))) { lines.push({ text: "{p} is in house {h}, a harder place.", values: { p: dk, h: houseOf(k, p[dk].signIndex) } }); points -= 1; }
    factors.push({ title: "{n}: the spouse indicator (Darakaraka)", titleValues: v, tone: toneOf(points, 1), lines: lines.length ? lines : [NOTHING] });
  }

  /* 4. The Navamsa */
  {
    const lines: Line[] = [];
    let points = 0;
    if (timeKnown) {
      const lord = rashiLord((k.ascendant.signIndex + 6) % 12) as SiderealPlanetName;
      const d = dignity(lord, d9(lord));
      if (strong(d) || weak(d)) { lines.push({ text: "In D9, the 7th lord {l} is {d}.", values: { l: lord, d } }); points += strong(d) ? 1 : -1; }
      if (p[lord].signIndex === d9(lord)) { lines.push({ text: "{l} is in the same sign in D1 and D9 (vargottama), which adds strength.", values: { l: lord } }); points += 1; }
    }
    const dv = dignity("Venus", d9("Venus"));
    if (strong(dv) || weak(dv)) { lines.push({ text: "In D9, Venus is {d}.", values: { d: dv } }); points += strong(dv) ? 1 : -1; }
    factors.push({ title: "{n}: marriage in the Navamsa (D9)", titleValues: v, tone: toneOf(points, 1), lines: lines.length ? lines : [NOTHING] });
  }
  return factors;
}

export function fitAnalysis(
  boy: Kundli, girl: Kundli, boyName: string, girlName: string, timeKnown: [boolean, boolean],
  gunas: { total: number; verdict: string; manglikFine: boolean }, now: number,
): Fit {
  const factors: Factor[] = [...personFactors(boy, boyName, timeKnown[0]), ...personFactors(girl, girlName, timeKnown[1])];

  factors.push({
    title: "The 36 Gunas in context",
    tone: gunas.total >= 28 ? "support" : gunas.total >= 18 ? "neutral" : "care",
    lines: [{ text: "The 36 Gunas score {s} of 36 ({v}).", values: { s: gunas.total, v: gunas.verdict } }],
  });
  factors.push({
    title: "Mangal Dosha balance",
    tone: gunas.manglikFine ? "support" : "care",
    lines: [{ text: gunas.manglikFine ? "Neither partner has an uncancelled Mangal Dosha, or both are balanced." : "One partner has an uncancelled Mangal Dosha: Remedial Support is recommended." }],
  });

  if (timeKnown[0] && timeKnown[1]) {
    const a = rashiLord(boy.ascendant.signIndex);
    const b = rashiLord(girl.ascendant.signIndex);
    const ab = naturalRelation(a, b);
    const ba = naturalRelation(b, a);
    const values = { a, b };
    const [tone, text] = ab === "friend" && ba === "friend" ? ["support", "The rising-sign lords {a} and {b} are friends: your approach to life fits."] as const
      : ab === "enemy" || ba === "enemy" ? ["care", "The rising-sign lords {a} and {b} are not friends: agree how you decide things."] as const
        : ["neutral", "The rising-sign lords {a} and {b} are neutral to each other."] as const;
    factors.push({ title: "Rising-sign lords", tone, lines: [{ text, values }] });
  }

  const links = karmicLinks(boy, boyName, girl, girlName, timeKnown).length + partnershipLinks(boy, boyName, girl, girlName, timeKnown).length;
  factors.push({
    title: "Links between the two charts",
    tone: links >= 3 ? "support" : "neutral",
    lines: [links ? { text: "{n} links found between the two charts (see Karmic Connection).", values: { n: links } } : { text: "No extra link between the charts beyond the gunas." }],
  });

  const running = (k: Kundli) => vimshottari(k, now).find((d) => d.current)?.lord;
  const x = running(boy);
  const y = running(girl);
  if (x && y) {
    const node = ["Rahu", "Ketu"];
    const ab = node.includes(x) || node.includes(y) ? "neutral" : naturalRelation(x as never, y as never);
    const ba = node.includes(x) || node.includes(y) ? "neutral" : naturalRelation(y as never, x as never);
    const rel = x === y ? "same" : ab === "friend" && ba === "friend" ? "friends" : ab === "enemy" || ba === "enemy" ? "enemies" : "neutral";
    factors.push({
      title: "Running life periods",
      tone: rel === "friends" ? "support" : rel === "enemies" ? "care" : "neutral",
      lines: [{ text: { same: "Both of you are in the {x} period, so you are moving through the same themes.", friends: "{a} is in the {x} period and {b} in the {y} period: these planets are friends.", enemies: "{a} is in the {x} period and {b} in the {y} period: these planets are not friends, so timing may differ.", neutral: "{a} is in the {x} period and {b} in the {y} period: these planets are neutral to each other." }[rel], values: { a: boyName, b: girlName, x, y } }],
    });
  }

  // Years when both charts are in a period that favours marriage.
  const until = new Date(now + 10 * 365.25 * 86_400_000).toISOString().slice(0, 10);
  const mine = windowsOf(boy, timeKnown[0], now, until);
  const theirs = windowsOf(girl, timeKnown[1], now, until);
  const raw: { from: string; to: string }[] = [];
  for (const m of mine) for (const t of theirs) {
    const from = m.from > t.from ? m.from : t.from;
    const to = m.to < t.to ? m.to : t.to;
    if (from < to) raw.push({ from, to });
  }
  raw.sort((p, q) => p.from.localeCompare(q.from));
  const windows: { from: string; to: string }[] = [];
  for (const w of raw) {
    const last = windows[windows.length - 1];
    if (last && w.from <= last.to) last.to = w.to > last.to ? w.to : last.to;
    else windows.push({ ...w });
  }
  factors.push({
    title: "Joint marriage windows",
    tone: windows.length ? "support" : "neutral",
    lines: windows.length
      ? windows.slice(0, 4).map((w) => ({ text: "{from} to {to}", values: { from: w.from, to: w.to } }))
      : [{ text: "No period in the next 10 years has both charts supporting marriage at once by this rule." }],
  });

  const support = factors.filter((f) => f.tone === "support").length;
  const care = factors.filter((f) => f.tone === "care").length;
  const net = support - care;
  const verdict: FitVerdict = net >= 5 ? "Strong fit" : net >= 2 ? "Good fit" : net >= -1 ? "Mixed fit" : "Needs care";
  return { verdict, support, neutral: factors.length - support - care, care, factors, windows };
}
