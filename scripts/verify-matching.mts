/**
 * Checks the astrology maths and matching rules. Run: npm run verify:matching
 */
import assert from "node:assert/strict";
import {
  ascendantTropical,
  calculateKundli,
  navamsaSignIndex,
  navamsaSignIndexFromParts,
} from "../lib/vedic-math.ts";
import { computeAshtaKoota, computeGana, VASHYA_MATRIX, YONI_TABLE, YONI_TABLE_ORDER, NAKSHATRA_YONI } from "../lib/gun-milan.ts";
import { computeManglik } from "../lib/dosha.ts";

/* Ayanamsa: Swiss Ephemeris Lahiri at J2000.0 is about 23.8571 degrees. */
const j2000 = calculateKundli("2000-01-01", "12:00", 0, 0);
assert.ok(Math.abs(j2000.ayanamsa.meanValue - 23.8571) < 0.0001, `ayanamsa ${j2000.ayanamsa.meanValue}`);

/* Ascendant: with 0h sidereal time at the equator, 0 Cancer (90 degrees) is rising. */
assert.ok(Math.abs(ascendantTropical(0, 0, 23.44) - 90) < 1e-9, "ascendant is the eastern point");

/* At sunrise the ascendant sits near the Sun; at sunset it is opposite (guards a 180 degree flip). */
const sunrise = calculateKundli("2000-03-20", "06:07", 0, 0);
const gap = (a: number, b: number) => Math.abs(((a - b + 540) % 360) - 180);
assert.ok(gap(sunrise.ascendantLongitude, sunrise.sunSiderealLongitude) < 5, "sunrise ascendant");

/* Planet longitudes against NASA JPL Horizons (apparent, ecliptic of date), 1990-05-15 03:00 UT. */
const NASA: Record<string, number> = {
  Sun: 54.0344892, Moon: 292.5448019, Mercury: 38.0628355, Venus: 12.3906754,
  Mars: 348.0552929, Jupiter: 99.4708711, Saturn: 295.2556292,
};
const kundli = calculateKundli("1990-05-15", "03:00", 28.6139, 77.209);
let worst = 0;
for (const planet of kundli.planets) {
  if (planet.name in NASA) {
    const error = Math.abs(planet.tropicalLongitude - NASA[planet.name]) * 3600;
    worst = Math.max(worst, error);
    assert.ok(error < 0.5, `${planet.name} differs from NASA by ${error} arcseconds`);
  }
}
assert.ok(gap(ascendantTropical(kundli.lstDegrees, 28.6139, kundli.obliquity), kundli.ascendant.tropicalLongitude) < 0.0001);
console.log(`Largest difference from NASA: ${worst.toFixed(3)} arcseconds`);

/* Navamsa: both calculation routes agree everywhere. */
for (let sign = 0; sign < 12; sign++) {
  for (let degree = 0.5; degree < 30; degree += 1) {
    assert.equal(navamsaSignIndexFromParts(sign, degree), navamsaSignIndex(sign * 30 + degree));
  }
}

/* Vashya and Gana cells that AstroSage's report was checked against (groom first). */
assert.deepEqual(
  [VASHYA_MATRIX.Chatushpada.Vanachara, VASHYA_MATRIX.Vanachara.Chatushpada, VASHYA_MATRIX.Nara.Keeta, VASHYA_MATRIX.Keeta.Nara, VASHYA_MATRIX.Nara.Jalachara],
  [0, 0.5, 0, 1, 0.5],
);
const star = (nakshatraIndex: number) => ({ rashiIndex: 0, nakshatraIndex, pada: 1, degreeInSign: 1 });
// Ashwini is Deva, Bharani is Manushya, Krittika is Rakshasa.
assert.deepEqual(
  [[0, 1], [1, 0], [0, 2], [2, 0], [1, 2], [2, 1]].map(([boy, girl]) => computeGana(star(boy), star(girl)).rawScore),
  [6, 5, 0, 1, 0, 0],
);

/* Yoni table is symmetric and covers every birth star. */
YONI_TABLE.forEach((row, i) => row.forEach((value, j) => assert.equal(value, YONI_TABLE[j][i], `yoni ${i},${j}`)));
assert.ok(NAKSHATRA_YONI.every((y) => YONI_TABLE_ORDER.includes(y.animal)));

/* Every pair of Moon positions (108 x 108 padas): cancellation rules hold. */
const moons = Array.from({ length: 108 }, (_, i) => ({
  rashiIndex: Math.floor(i / 9),
  nakshatraIndex: Math.floor(i / 4),
  pada: (i % 4) + 1,
  degreeInSign: (i % 9) * (10 / 3) + 1,
}));
for (const boy of moons) {
  for (const girl of moons) {
    const match = computeAshtaKoota(boy, girl);
    assert.ok(match.totalScore >= match.rawTotalScore && match.totalScore <= 36);
    for (const k of match.list) {
      if (k.bhanga) {
        assert.equal(k.rawScore, 0);
        assert.equal(k.effectiveScore, k.max);
        assert.ok(k.bhangaReasons.length > 0);
      } else assert.equal(k.effectiveScore, k.rawScore);
    }
    if (boy === girl && match.kootas.Nadi.dosha) assert.equal(match.kootas.Nadi.bhanga, false, "identical star and pada");
  }
}

/* A koota-by-koota result checked against an AstroSage matching report: 21 of 36. */
const reference = computeAshtaKoota(
  { rashiIndex: 7, nakshatraIndex: 17, pada: 1, degreeInSign: 18.7 },
  { rashiIndex: 3, nakshatraIndex: 7, pada: 1, degreeInSign: 4.3 },
);
assert.deepEqual(reference.list.map((k) => k.effectiveScore), [1, 1, 3, 3, 4, 1, 0, 8]);

/* Manglik: Mars in the 7th (Libra) from an Aries Lagna with no relief is active. */
const base = { marsSignIndex: 6, lagnaSignIndex: 0, moonSignIndex: 4, venusSignIndex: 4, jupiterSignIndex: 7 };
assert.equal(computeManglik(base).manglik, true);
assert.equal(computeManglik({ ...base, jupiterSignIndex: 6 }).manglik, false, "Jupiter joins Mars");
assert.equal(computeManglik({ ...base, moonSignIndex: 6 }).checks[0].active, false, "Moon joins Mars");
assert.equal(computeManglik({ ...base, marsSignIndex: 9, lagnaSignIndex: 3 }).manglik, false, "exalted Mars");

console.log("OK: ayanamsa, NASA comparison, navamsa, koota rules (11,664 pairs) and Manglik rules.");
