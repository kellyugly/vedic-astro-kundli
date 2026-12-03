/**
 * scripts/verify-ascendant-offset.mts
 * ---------------------------------------------------------------------------
 * CRITICAL-BUG-FIX VERIFICATION (runs with `node --experimental-strip-types`
 * on Node 18.19+/22; no test framework needed).
 *
 * Verifies end to end:
 *   1. `geo-tz` resolves Kanda / India to the official political IANA zone
 *      "Asia/Kolkata".
 *   2. No longitude-based estimation: offset comes from tzdata.
 *   3. Kanda / India returns UTC+05:30 (+05:30, 330 min, 5.5 h; no DST).
 *   4. The Ascendant (Lagna) calculation applies THIS correct offset:
 *      local civil time at the place -> UTC instant -> sidereal time ->
 *      ascendant. Local +05:30 == explicit UTC == absolute UTC instant,
 *      and the ascendant responds to the offset (wrong offset != correct).
 *
 * Run: npm run verify:ascendant
 * ---------------------------------------------------------------------------
 */

import assert from "node:assert/strict";
import {
  ascendantTropical,
  calculateKundli,
  getSign,
  normalizeDegrees,
} from "../lib/vedic-math.ts";
import {
  appendOffsetToTime,
  resolveTimezoneOffset,
  utcOffsetStringFromMinutes,
} from "../lib/timezone.ts";

/* Kanda, Chamoli, Uttarakhand, India. */
const KANDA_LAT = 30.2667;
const KANDA_LON = 79.2833;
const KANDA_PRECISE_LAT = 30.266700;
const KANDA_PRECISE_LON = 79.283300;

const DATE = "1990-05-15";
const LOCAL_TIME = "08:30"; // local civil time at Kanda
const INDIA_OFFSET_MINUTES = 330; // UTC+05:30
const INDIA_OFFSET_STRING = "+05:30";

async function main(): Promise<void> {
  /* ---- 1 + 2 + 3: timezone resolution (geo-tz, no longitude math) ---- */
  for (const [label, lat, lon] of [
    ["Kanda/India", KANDA_LAT, KANDA_LON],
    ["Kanda/India (6-dp)", KANDA_PRECISE_LAT, KANDA_PRECISE_LON],
    ["Kolkata/India", 22.5726, 88.3639],
    ["New Delhi/India", 28.6139, 77.209],
    ["Mumbai/India", 19.076, 72.8777],
    ["Chennai/India", 13.0827, 80.2707],
  ] as const) {
    const tz = await resolveTimezoneOffset(lat, lon, { localDate: DATE, localTime: LOCAL_TIME });
    assert.equal(tz.timeZone, "Asia/Kolkata", `${label}: IANA zone`);
    assert.equal(tz.source, "geo-tz", `${label}: source`);
    assert.equal(tz.utcOffsetMinutes, INDIA_OFFSET_MINUTES, `${label}: UTC+05:30 minutes`);
    assert.equal(tz.utcOffsetString, INDIA_OFFSET_STRING, `${label}: UTC+05:30 string`);
    assert.equal(tz.utcOffsetHours, 5.5, `${label}: UTC+05:30 hours`);
    assert.equal(tz.standardUtcOffsetMinutes, INDIA_OFFSET_MINUTES, `${label}: standard offset`);
    assert.equal(tz.hasDaylightSaving, false, `${label}: no DST`);
    assert.equal(tz.isDaylightSavingActive, false, `${label}: DST inactive`);
  }
  assert.equal(utcOffsetStringFromMinutes(INDIA_OFFSET_MINUTES), INDIA_OFFSET_STRING);

  /* ---- 4: Ascendant applies the correct +05:30 offset ---- */
  const tz = await resolveTimezoneOffset(KANDA_LAT, KANDA_LON, { localDate: DATE, localTime: LOCAL_TIME });
  const offsetMinutes = tz.utcOffsetMinutes; // 330
  assert.equal(offsetMinutes, INDIA_OFFSET_MINUTES);

  // Exactly what app/api/kundli does: embed the correct offset on local time.
  const timeValue = tz.localTimeWithOffset ?? appendOffsetToTime(LOCAL_TIME, offsetMinutes);
  assert.equal(timeValue, "08:30+05:30");
  assert.equal(tz.localTimeWithOffset, "08:30+05:30");
  assert.equal(tz.utcIso, `${DATE}T03:00:00.000Z`); // 08:30 IST -> 03:00 UTC

  const kundli = calculateKundli(DATE, timeValue, KANDA_LAT, KANDA_LON);

  // (a) UTC instant: local - 05:30. (08:30 IST -> 03:00 UTC.)
  const expectedUtcMs = Date.UTC(1990, 4, 15, 8, 30) - offsetMinutes * 60_000;
  assert.equal(kundli.timestamp, expectedUtcMs, "UTC instant = local - 05:30");
  assert.equal(kundli.date, `${DATE}T03:00:00.000Z`, "kundli.date UTC");
  assert.equal(kundli.timeSystem, "UTC");

  // (b) ascendant derived from LST = GAST + lon/15 at THAT UTC instant,
  //     then ayanamsa for sidereal. (lon/15 here is sidereal-time math,
  //     NOT timezone estimation.)
  const recomputedTropical = ascendantTropical(kundli.lstDegrees, KANDA_LAT, kundli.obliquity);
  assert.ok(Math.abs(recomputedTropical - kundli.ascendant.tropicalLongitude) < 1e-9, "tropical ascendant");
  const expectedSidereal = normalizeDegrees(kundli.ascendant.tropicalLongitude - kundli.ayanamsa.value);
  assert.ok(Math.abs(expectedSidereal - kundli.ascendant.siderealLongitude) < 1e-9, "sidereal ascendant");
  assert.equal(kundli.ascendant.siderealLongitude, kundli.ascendantLongitude);
  const sign = getSign(kundli.ascendant.siderealLongitude);
  assert.equal(sign.sign, kundli.ascendant.sign);
  assert.equal(sign.signIndex, kundli.ascendant.signIndex);
  assert.ok(Math.abs(sign.degreeInSign - kundli.ascendant.degreeInSign) < 1e-9);
  assert.ok(Math.abs(kundli.ascendant.ramc - kundli.lstDegrees) < 1e-9, "RAMC = LST degrees");

  // (c) equivalent inputs give IDENTICAL ascendant:
  //     local+05:30 == explicit UTC == absolute UTC instant.
  const embedded = calculateKundli(DATE, "08:30+05:30", KANDA_LAT, KANDA_LON);
  const explicitUtc = calculateKundli(DATE, "03:00", KANDA_LAT, KANDA_LON);
  const absolute = calculateKundli(`${DATE}T03:00:00Z`, null, KANDA_LAT, KANDA_LON);
  for (const [label, other] of [["embedded +05:30", embedded], ["explicit UTC", explicitUtc], ["absolute UTC", absolute]] as const) {
    assert.equal(other.timestamp, kundli.timestamp, `${label}: timestamp`);
    assert.ok(Math.abs(other.ascendantLongitude - kundli.ascendantLongitude) < 1e-9, `${label}: ascendant`);
  }
  assert.ok(
    Math.abs(embedded.ascendantLongitude - kundli.ascendantLongitude) < 1e-9,
    "ascendant uses correct +05:30 offset",
  );

  // (d) the offset actually changes the ascendant: assuming UTC (no +05:30)
  //     shifts the instant by +330 min and gives a DIFFERENT ascendant.
  const wrongNoOffset = calculateKundli(DATE, LOCAL_TIME, KANDA_LAT, KANDA_LON);
  assert.equal(kundli.timestamp - wrongNoOffset.timestamp, -offsetMinutes * 60_000, "no-offset path is +330 min late");
  assert.ok(
    Math.abs(wrongNoOffset.ascendantLongitude - kundli.ascendantLongitude) > 1e-6,
    "ascendant responds to correct offset",
  );

  console.log("OK — Kanda/India -> Asia/Kolkata UTC+05:30 (geo-tz, no longitude math)");
  console.log(`     Ascendant uses correct offset: ${DATE} ${LOCAL_TIME}+05:30 -> ${kundli.date}`);
  console.log(`     siderealLongitude=${kundli.ascendantLongitude.toFixed(6)} sign=${kundli.ascendant.sign} LST=${kundli.lst.toFixed(4)}h RAMC=${kundli.ascendant.ramc.toFixed(4)}°`);
}

main().catch((err) => {
  console.error("VERIFICATION FAILED:", err);
  process.exit(1);
});
