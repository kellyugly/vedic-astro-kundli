"use client";

/** What the current life period, Sade Sati, Kaal Sarp and the Rahu–Ketu axis mean for one person. */

import { useT } from "@/lib/i18n";
import { strengthLine } from "@/lib/chart-insights";
import { areaOf, hasKaalSarp, houseOf, type vimshottari } from "@/lib/insights";
import { DASHA_BRINGS, DASHA_DO, KAAL, KAAL_NAMES, SADE, SUB_ADDS } from "@/lib/deep-timing";
import { AXIS } from "@/lib/deep-karma";
import type { Kundli, SiderealPlanetName } from "@/lib/vedic-math";

export function DashaMeaning({ kundli, dashas, timeKnown }: { kundli: Kundli; dashas: ReturnType<typeof vimshottari>; timeKnown: boolean }) {
  const { t } = useT();
  const index = dashas.findIndex((d) => d.current);
  const running = dashas[index];
  const next = dashas[index + 1];
  const sub = running?.sub.find((s) => s.current);
  const intro = <p>{t("A dasha is a planet's turn to run your life. The main period sets the theme for years and the sub-period colours the months. A planet that is strong in your chart shows its better side.")}</p>;
  if (!running) return <div className="max-w-3xl leading-6">{intro}</div>;
  const planet = kundli.siderealPlanets[running.lord as SiderealPlanetName];
  const house = houseOf(kundli, planet.signIndex);
  const strength = running.lord === "Rahu" || running.lord === "Ketu" ? null : strengthLine(running.lord as SiderealPlanetName, planet.signIndex, kundli);
  return (
    <div className="flex max-w-3xl flex-col gap-3 leading-6">
      {intro}
      <div className="rounded-xl border border-orange-300 bg-orange-50 p-4">
        <p className="font-semibold text-[#6d1f2b]">{t("Your period now: {p}, until {d}.", { p: running.lord, d: running.end })}</p>
        <p className="mt-1">{t(DASHA_BRINGS[running.lord][0])}</p>
        {timeKnown ? <p className="mt-1">{t("It sits in house {h} of your chart, so these matter most now: {area}.", { h: house, area: areaOf(house) })}</p> : null}
        {strength ? <p className="mt-1">{t(strength.text, strength.values)}</p> : null}
        <p className="mt-2 font-medium text-stone-900">{t(DASHA_DO[running.lord][0])}</p>
        {sub ? (
          <p className="mt-2 border-t border-orange-200 pt-2">
            {t(SUB_ADDS[sub.lord][0])} <span className="text-stone-500">({sub.start} – {sub.end})</span>
          </p>
        ) : null}
      </div>
      {next ? (
        <div className="rounded-xl border border-stone-200 p-4">
          <p className="font-semibold text-[#6d1f2b]">{t("What comes next: {p}, from {d}.", { p: next.lord, d: next.start })}</p>
          <p className="mt-1">{t(DASHA_BRINGS[next.lord][0])}</p>
        </div>
      ) : null}
    </div>
  );
}

const PHASES = ["Rising", "Peak", "Setting"] as const;

export function SadeSatiMeaning({ active, nextStart }: { active: string | null; nextStart: string | null }) {
  const { t } = useT();
  return (
    <div className="flex max-w-3xl flex-col gap-3 leading-6">
      <p>{t(SADE.what[0])}</p>
      {!active && nextStart ? <p className="font-semibold text-stone-900">{t(SADE.next[0], { d: nextStart })}</p> : null}
      <ul className="flex flex-col gap-2">
        {PHASES.map((phase) => (
          <li key={phase} className={`rounded-xl border p-3 ${phase === active ? "border-orange-400 bg-orange-50" : "border-stone-200"}`}>
            <p className="font-semibold text-[#6d1f2b]">{t(phase)} {phase === active ? t("◀ now") : ""}</p>
            <p>{t(SADE[phase][0])}</p>
          </li>
        ))}
      </ul>
      <p>{t(SADE.help[0])}</p>
    </div>
  );
}

export function KaalSarpMeaning({ kundli, timeKnown }: { kundli: Kundli; timeKnown: boolean }) {
  const { t } = useT();
  const house = houseOf(kundli, kundli.siderealPlanets.Rahu.signIndex);
  return (
    <div className="flex max-w-3xl flex-col gap-2 leading-6">
      <p>{t(KAAL.what[0])}</p>
      {hasKaalSarp(kundli) ? (
        <>
          <p>{t(KAAL.present[0])}</p>
          {timeKnown ? <p className="font-semibold text-stone-900">{t(KAAL.type[0], { n: KAAL_NAMES[house - 1][0], h: house, area: areaOf(house) })}</p> : null}
          <p>{t(KAAL.help[0])}</p>
        </>
      ) : (
        <p>{t(KAAL.absent[0])}</p>
      )}
    </div>
  );
}

/** Past life (Ketu) and this life (Rahu), by house. */
export function PastAndPresent({ kundli, timeKnown }: { kundli: Kundli; timeKnown: boolean }) {
  const { t } = useT();
  if (!timeKnown) return <p>{t("Birth time is needed to read past life and this life from the houses.")}</p>;
  const rahu = houseOf(kundli, kundli.siderealPlanets.Rahu.signIndex);
  const [past, now] = AXIS[rahu - 1];
  return (
    <div className="flex max-w-3xl flex-col gap-2 leading-6">
      <p>{t(past[0])}</p>
      <p>{t(now[0])}</p>
      <p className="text-xs text-stone-500">{t("From your chart:")} {t("Ketu in house {k}, Rahu in house {r}.", { k: ((rahu + 5) % 12) + 1, r: rahu })}</p>
    </div>
  );
}
