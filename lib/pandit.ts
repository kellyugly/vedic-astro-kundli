/**
 * Checks a pandit commonly makes beside the 36 gunas. Star-based checks follow
 * the South Indian porutham tables. None of them changes the score.
 */

import { hasKaalSarp, vimshottari } from "./insights.ts";
import { remarriageView } from "./remarriage.ts";
import type { Kundli } from "./vedic-math.ts";

export interface PanditCheck {
  title: string;
  text: string;
  good: boolean;
  values?: Record<string, string | number>;
}

/** Star indices (0 = Ashwini): feet, waist, navel, neck, head. */
const RAJJU = [
  [0, 8, 9, 17, 18, 26],
  [1, 7, 10, 16, 19, 25],
  [2, 6, 11, 15, 20, 24],
  [3, 5, 12, 14, 21, 23],
  [4, 13, 22],
];

const VEDHA = [
  [0, 17], [1, 16], [2, 15], [3, 14], [5, 21], [6, 20], [7, 19], [8, 18], [9, 26],
  [10, 25], [11, 24], [12, 23], [4, 13], [4, 22], [13, 22],
];

export function panditChecks(
  boy: Kundli, girl: Kundli, boyName: string, girlName: string, timeKnown: [boolean, boolean], now: number,
): PanditCheck[] {
  const b = boy.moonNakshatra.index;
  const g = girl.moonNakshatra.index;
  const rajju = !RAJJU.some((group) => group.includes(b) && group.includes(g));
  const vedha = !VEDHA.some(([x, y]) => (x === b && y === g) || (x === g && y === b));
  const count = ((b - g + 27) % 27) + 1; // from the bride's star to the groom's
  const mahendra = [4, 7, 10, 13, 16, 19, 22, 25].includes(count);
  const checks: PanditCheck[] = [
    { title: "Rajju (strength of the bond)", good: rajju, text: rajju ? "The two birth stars fall in different Rajju groups." : "Both birth stars are in the same Rajju group, which South Indian matching treats seriously." },
    { title: "Vedha (stars that obstruct)", good: vedha, text: vedha ? "The birth stars do not obstruct each other." : "The birth stars form a Vedha pair." },
    { title: "Mahendra (growth of family)", good: mahendra, text: mahendra ? "Mahendra is present." : "Mahendra is not present. This is a missing bonus, not a dosha." },
    { title: "Stree Deergha (lasting wellbeing)", good: count > 13, text: count > 13 ? "The groom's star is well beyond the bride's star." : "The two stars are close in count; some astrologers ask for care." },
  ];

  // Major-period changes of both people within a year of each other.
  const changes = (k: Kundli) =>
    vimshottari(k, now).map((d) => Date.parse(d.end)).filter((t) => t > now && t < now + 25 * 365.25 * 86_400_000);
  const theirs = changes(girl);
  const clash = changes(boy).find((t) => theirs.some((u) => Math.abs(t - u) < 365.25 * 86_400_000));
  checks.push({
    title: "Life periods changing together (Dasha Sandhi)",
    good: !clash,
    text: clash
      ? "Both have a major period change around {year}; plan big decisions with care."
      : "No major life periods change within a year of each other in the next 25 years.",
    values: clash ? { year: new Date(clash).getUTCFullYear() } : undefined,
  });

  const today = new Date(now).toISOString().slice(0, 10);
  [[boy, boyName, timeKnown[0]], [girl, girlName, timeKnown[1]]].forEach((entry) => {
    const [k, name, known] = entry as [Kundli, string, boolean];
    if (known) {
      const seventh = remarriageView(k)[0];
      const good = !seventh.reading.startsWith("Needs") && !seventh.reading.startsWith("Mixed");
      checks.push({ title: "7th house of marriage: {name}", values: { name }, good, text: good ? "Nothing testing was found in the 7th house or its ruler." : "The 7th house or its ruler has a testing signal; patience helps." });
    }
    const sadeSati = k.sadeSati.some((p) => p.start <= today && p.end >= today);
    checks.push({ title: "Sade Sati today: {name}", values: { name }, good: !sadeSati, text: sadeSati ? "Running now; a time for patience, not a bar to marriage." : "Not running now." });
    const kaalSarp = hasKaalSarp(k);
    checks.push({ title: "Kaal Sarp check: {name}", values: { name }, good: !kaalSarp, text: kaalSarp ? "Present; ask an astrologer how much weight it deserves." : "Not present." });
  });
  return checks;
}

export const FAMILY_CHECKLIST = [
  "Both partners' free consent",
  "Health check-ups and genetic screening",
  "Gotra and family customs, if your family follows them",
  "Money, career plans, where you will live and children",
  "Wedding date (muhurta) chosen with a pandit",
];
