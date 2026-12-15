"use client";

/** Detailed birth chart for one person, on a light "paper" surface. */

import { useState } from "react";
import { useT } from "@/lib/i18n";
import { MarriageInsights, YogaList } from "@/components/ChartInsights";
import { AshtakavargaBlock, VarshphalBlock } from "@/components/YearAndStrength";
import { DashaMeaning, KaalSarpMeaning, PastAndPresent, SadeSatiMeaning } from "@/components/Timing";
import type { ReactNode } from "react";
import type { Kundli, SiderealPlanetName } from "@/lib/vedic-math";
import {
  basicDetails,
  degrees,
  dignity,
  gemstones,
  hasKaalSarp,
  houseOf,
  numerologyProfile,
  readings,
  vimshottari,
} from "@/lib/insights";

const PLANETS: SiderealPlanetName[] = ["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn", "Rahu", "Ketu"];

function Block({ title, hint, children, open = false }: { title: string; hint: string; children: ReactNode; open?: boolean }) {
  const { t } = useT();
  return (
    <details open={open} className="rounded-xl border border-[#d9c7a0] bg-white/60 p-4">
      <summary className="cursor-pointer">
        <span className="font-serif text-lg font-semibold text-[#6d1f2b]">{t(title)}</span>
        <span className="block text-sm text-stone-600">{t(hint)}</span>
      </summary>
      <div className="mt-4 text-sm text-stone-700">{children}</div>
    </details>
  );
}

function Group({ title }: { title: string }) {
  const { t } = useT();
  return <h3 className="mt-4 text-xs font-bold uppercase tracking-widest text-orange-800">{t(title)}</h3>;
}

function Table({ head, rows }: { head: string[]; rows: (string | number)[][] }) {
  const { t } = useT();
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[420px] text-left">
        <thead className="text-xs uppercase tracking-wider text-stone-500">
          <tr>{head.map((h) => <th key={h} className="py-1 pr-3">{h ? t(h) : h}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i} className="border-t border-stone-200">
              {row.map((cell, j) => <td key={j} className="py-1.5 pr-3">{typeof cell === "string" ? t(cell) : cell}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function KundliDetails({ kundli, name, birthDate, timeKnown, tzMinutes = null, inReport = false }: {
  kundli: Kundli; name: string; birthDate: string | null; timeKnown: boolean;
  /** The birth place's offset from UTC, for showing the Varshphal moment in local time. */
  tzMinutes?: number | null;
  /** Inside the matching report: marriage insights are shown above, and everything starts folded. */
  inReport?: boolean;
}) {
  const { t } = useT();
  const [now] = useState(() => Date.now());
  const today = new Date(now).toISOString().slice(0, 10);
  const dashas = vimshottari(kundli, now);
  const running = dashas.find((d) => d.current);
  const sub = running?.sub.find((s) => s.current);
  const sadeSati = kundli.sadeSati.filter((p) => p.end >= today).slice(0, 9);
  const inSadeSati = kundli.sadeSati.find((p) => p.start <= today && p.end >= today);

  return (
    <div className="flex flex-col gap-3 text-left [color-scheme:light]">
      {!timeKnown ? (
        <p className="rounded-lg bg-amber-100 p-3 text-sm text-amber-900">
          {t("Birth time is missing, so anything based on the rising sign (houses, readings, gemstones) is unreliable.")}
        </p>
      ) : null}

      <Group title="Your nature" />
      <Block open={!inReport} title="Basic details" hint="Your birth star, signs and the lunar calendar on the day you were born.">
        <dl className="grid gap-x-6 gap-y-2 sm:grid-cols-2">
          {basicDetails(kundli, birthDate).map(([label, value]) => (
            <div key={label} className="flex justify-between gap-3 border-b border-stone-200 pb-1">
              <dt className="text-stone-500">{t(label)}</dt>
              <dd className="text-right font-medium text-stone-900">{t(value)}</dd>
            </div>
          ))}
        </dl>
      </Block>

      <Block open={!inReport} title="What the chart says" hint="Your nature, career, money, partnership and health habits.">
        <div className="mb-4 max-w-3xl rounded-xl bg-orange-50 p-4 text-sm leading-7 text-stone-700">
          <p className="font-semibold text-orange-900">{t("How to read this")}</p>
          <p>{t("Your chart has 12 houses, and each house covers one area of life: for example the 2nd is money and family, the 7th is marriage and partnership.")} {t("Every house has a ruling planet. The house where that planet sits shows which area of life that matter is tied to.")} {t("A planet that is exalted (at its strongest) or in its own sign gives good results; a weak one, or one in a hard house (6th, 8th or 12th), needs more effort.")}</p>
        </div>
        {readings(kundli).map((r) => (
          <div key={r.title} className="mb-3 max-w-3xl">
            <h4 className="font-semibold text-stone-900">{t(r.title)}</h4>
            <p className="leading-6">{t(r.text)}</p>
          </div>
        ))}
      </Block>

      <Group title="Planets and yogas" />
      <Block title="Planet positions" hint="Where each planet was. R means it appeared to move backwards.">
        <Table
          head={["Planet", "Sign", "Degree", "Birth star · pada", "House", "Navamsa", "Strength"]}
          rows={PLANETS.map((n) => {
            const p = kundli.siderealPlanets[n];
            return [`${n}${p.retrograde ? " (R)" : ""}`, p.sign, degrees(p.degreeInSign), `${p.nakshatra} · ${p.pada}`, houseOf(kundli, p.signIndex), p.navamsa.d9Sign, dignity(n, p.signIndex)];
          })}
        />
      </Block>

      <Block title="Ashtakavarga (strength of houses)" hint="How many benefic points each house holds, and which areas of life are strong.">
        <AshtakavargaBlock kundli={kundli} timeKnown={timeKnown} />
      </Block>

      <Block open={!inReport} title="Yogas (special combinations)" hint="What they are, what each one gives you and when it shows.">
        <YogaList kundli={kundli} timeKnown={timeKnown} />
      </Block>

      {inReport ? null : (
        <>
      <Group title="Marriage" />
      <Block open title="Marriage insights from D1 and D9" hint="Your partner, how the marriage plays out and how you love.">
        <MarriageInsights kundli={kundli} timeKnown={timeKnown} />
      </Block>

        </>
      )}

      <Group title="Past life and this life" />
      <Block open={!inReport} title="Past life and this life (Rahu–Ketu)" hint="Rahu and Ketu are read as the thread between lives: Ketu shows what you bring from before, Rahu what this life pushes you to learn.">
        <PastAndPresent kundli={kundli} timeKnown={timeKnown} />
      </Block>

      <Group title="Timing in your life" />
      <Block open={!inReport} title="Life periods (Vimshottari Dasha)" hint={running && sub ? t("Now running: {a} period, {b} sub-period until {d}.", { a: running.lord, b: sub.lord, d: sub.end }) : "The planetary periods of your life."}>
        <DashaMeaning kundli={kundli} dashas={dashas} timeKnown={timeKnown} />
        <details className="mt-3">
          <summary className="cursor-pointer py-2 font-semibold text-stone-900">{t("All periods and dates")}</summary>
          <Table head={["Main period", "From", "To", ""]} rows={dashas.map((d) => [d.lord, d.start, d.end, d.current ? "◀ now" : ""])} />
          {running ? (
            <>
              <h4 className="mb-1 mt-4 font-semibold">{t("Sub-periods inside {x}", { x: running.lord })}</h4>
              <Table head={["Sub-period", "From", "To", ""]} rows={running.sub.map((d) => [d.lord, d.start, d.end, d.current ? "◀ now" : ""])} />
            </>
          ) : null}
        </details>
      </Block>

      <Block title="Varshphal (this year's chart)" hint="The chart of the year that starts on your solar return, with the theme of the year.">
        <VarshphalBlock kundli={kundli} tzMinutes={tzMinutes} timeKnown={timeKnown} />
      </Block>

      <Block open={!inReport && Boolean(inSadeSati)} title="Sade Sati (Saturn's 7½ years)" hint={inSadeSati ? t("Active now: {p} phase until about {d}.", { p: inSadeSati.phase, d: inSadeSati.end }) : "Not active today."}>
        <SadeSatiMeaning active={inSadeSati?.phase ?? null} nextStart={sadeSati.find((p) => p.start > today)?.start ?? null} />
        <details className="mt-3">
          <summary className="cursor-pointer py-2 font-semibold text-stone-900">{t("All periods and dates")}</summary>
          <p className="mb-2">{t("Saturn can step back and forth, so a phase may appear twice.")}</p>
          <Table head={["Phase", "From", "To"]} rows={sadeSati.map((p) => [p.phase, p.start, p.end])} />
        </details>
      </Block>

      <Block open={!inReport && hasKaalSarp(kundli)} title="Kaal Sarp check" hint={hasKaalSarp(kundli) ? "All planets fall on one side of Rahu and Ketu." : "Not present in this chart."}>
        <KaalSarpMeaning kundli={kundli} timeKnown={timeKnown} />
      </Block>

      <Group title="Stones and numbers" />
      <Block title="Gemstones, metals and colours" hint="Based on the rulers of your 1st, 5th and 9th houses.">
        <div className="grid gap-3 md:grid-cols-3">
          {gemstones(kundli).map((g) => (
            <div key={g.purpose} className="rounded-lg border border-stone-200 p-3">
              <p className="text-xs uppercase tracking-wider text-[#8a6a1f]">{t(g.purpose)}</p>
              <p className="mt-1 font-serif text-lg font-semibold text-stone-900">{t(g.gem)}</p>
              <p>{t("Planet: {x}", { x: g.planet })}</p>
              <p>{t("Metal: {x}", { x: g.metal })}</p>
              <p>{t("Wear on: {f}, {d}", { f: g.finger, d: g.day })}</p>
              <p>{t("Colours: {x}", { x: g.colour })}</p>
              <p className="italic">{t(`${g.mantra} (108×)`)}</p>
            </div>
          ))}
        </div>
        <p className="mt-3 text-xs text-stone-500">{t("Ask a qualified astrologer before buying or wearing a stone, especially blue sapphire. Other methods (for example Moon-sign lucky stones) give different answers.")}</p>
      </Block>

      {birthDate ? (
        <Block title="Numerology" hint="Numbers from your date of birth and name.">
          <div className="grid gap-3 md:grid-cols-3">
            {numerologyProfile(birthDate, name).map((n) => (
              <div key={n.label} className="rounded-lg border border-stone-200 p-3">
                <p className="text-xs uppercase tracking-wider text-[#8a6a1f]">{t(n.label)}</p>
                <p className="font-serif text-3xl font-semibold text-[#6d1f2b]">{n.number}</p>
                <p>{t("Ruled by {p}: {n}.", { p: n.planet, n: n.nature })}</p>
                <p>{t("Friendly numbers: {x}", { x: n.friends.join(", ") })}</p>
                <p>{t("Colours: {x}", { x: n.colour })}</p>
                <p>{t("Day: {x}", { x: n.day })}</p>
                <p>{t("Gem: {x}", { x: n.gem })}</p>
              </div>
            ))}
          </div>
        </Block>
      ) : null}
    </div>
  );
}
