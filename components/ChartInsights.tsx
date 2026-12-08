"use client";

import { useState } from "react";
import { useT } from "@/lib/i18n";
import { marriageInsights, yogas, type Finding } from "@/lib/chart-insights";
import { vimshottari } from "@/lib/insights";
import type { Kundli } from "@/lib/vedic-math";

export function FindingCards({ items }: { items: Finding[] }) {
  const { t } = useT();
  return (
    <ul className="grid gap-3 md:grid-cols-2">
      {items.map((f) => (
        <li key={f.title} className="break-inside-avoid rounded-xl border border-[#d9c7a0] bg-white/60 p-4 text-sm leading-6 text-stone-700">
          <p className="font-semibold text-[#6d1f2b]">{t(f.title)}</p>
          <p className="mt-1">{t(f.text, f.values)}</p>
          {f.more?.map((m, i) => <p key={i} className="mt-1">{t(m.text, m.values)}</p>)}
          {f.basis ? (
            <p className="mt-2 border-t border-stone-200 pt-2 text-xs leading-5 text-stone-500">
              {t("From your chart:")} {f.basis.map((b) => t(b.text, b.values)).join(" ")}
            </p>
          ) : null}
        </li>
      ))}
    </ul>
  );
}

/** D1 and D9 findings that bear on marriage. */
export function MarriageInsights({ kundli, timeKnown }: { kundli: Kundli; timeKnown: boolean }) {
  const { t } = useT();
  return (
    <div className="flex flex-col gap-3">
      <FindingCards items={marriageInsights(kundli, timeKnown)} />
      {!timeKnown ? <p className="rounded-xl bg-amber-100 p-4 text-sm text-amber-900">{t("Without a birth time the 7th house and the Navamsa rising sign cannot be read.")}</p> : null}
    </div>
  );
}

export function YogaList({ kundli, timeKnown }: { kundli: Kundli; timeKnown: boolean }) {
  const { t } = useT();
  const [now] = useState(() => Date.now());
  const today = new Date(now).toISOString().slice(0, 10);
  const found = yogas(kundli, timeKnown);
  const dashas = vimshottari(kundli, now);
  return (
    <div className="flex flex-col gap-3">
      <p className="max-w-3xl leading-6">{t("A yoga is a special combination of planets. It shows most during the periods of the planets that form it, and gives more when they are strong.")}</p>
      {!found.length ? (
        <p className="max-w-3xl leading-6">{t("None of the eight yogas checked here is in your chart. This is common and does not make a chart weak; your house rulers and life periods matter more.")}</p>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {found.map((y) => {
            const coming = dashas.filter((d) => (y.planets as string[]).includes(d.lord) && d.end >= today);
            return (
              <li key={y.name} className="rounded-xl border border-stone-200 p-4 leading-6">
                <p className="font-semibold text-[#6d1f2b]">{t(y.name)}</p>
                <p className="text-xs text-stone-500">{t(y.why, y.values)}</p>
                <p className="mt-2 font-semibold text-stone-900">{t("What it does for you")}</p>
                <p>{t(y.effect)}</p>
                {y.note ? <p className="mt-1 text-amber-900">{t(y.note)}</p> : null}
                <p className="mt-2 font-semibold text-stone-900">{t("When it shows")}</p>
                {coming.length ? (
                  coming.map((d) => (
                    <p key={d.lord}>
                      {t(d.current ? "{p} main period: {from} to {to} (running now)." : "{p} main period: {from} to {to}.", { p: d.lord, from: d.start, to: d.end })}
                    </p>
                  ))
                ) : (
                  <p>{t("Its main periods are already past; it still shows in sub-periods of these planets.")}</p>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
