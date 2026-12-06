"use client";

import { useT } from "@/lib/i18n";
import { marriageInsights, yogas, type Finding } from "@/lib/chart-insights";
import type { Kundli } from "@/lib/vedic-math";

export function FindingCards({ items }: { items: Finding[] }) {
  const { t } = useT();
  return (
    <ul className="grid gap-3 md:grid-cols-2">
      {items.map((f) => (
        <li key={f.title} className="rounded-xl border border-[#d9c7a0] bg-white/60 p-4 text-sm leading-6 text-stone-700">
          <p className="font-semibold text-[#6d1f2b]">{t(f.title)}</p>
          <p className="mt-1">{t(f.text, f.values)}</p>
          {f.more?.map((m, i) => <p key={i} className="mt-1">{t(m.text, m.values)}</p>)}
        </li>
      ))}
    </ul>
  );
}

/** D1 and D9 findings that bear on marriage. */
export function MarriageInsights({ kundli, timeKnown }: { kundli: Kundli; timeKnown: boolean }) {
  const { t } = useT();
  return (
    <ul className="grid gap-3 md:grid-cols-2">
      {marriageInsights(kundli, timeKnown).map((f) => (
        <li key={f.title} className="rounded-xl border border-[#d9c7a0] bg-white/60 p-4 text-sm leading-6 text-stone-700">
          <p className="font-semibold text-[#6d1f2b]">{t(f.title)}</p>
          <p className="mt-1">{t(f.text, f.values)}</p>
          {f.more?.map((m, i) => <p key={i} className="mt-1">{t(m.text, m.values)}</p>)}
        </li>
      ))}
      {!timeKnown ? <li className="rounded-xl bg-amber-100 p-4 text-sm text-amber-900 md:col-span-2">{t("Without a birth time the 7th house and the Navamsa rising sign cannot be read.")}</li> : null}
    </ul>
  );
}

export function YogaList({ kundli, timeKnown }: { kundli: Kundli; timeKnown: boolean }) {
  const { t } = useT();
  const found = yogas(kundli, timeKnown);
  if (!found.length) return <p>{t("None of the classical yogas checked here is present in this chart.")}</p>;
  return (
    <ul className="grid gap-3 md:grid-cols-2">
      {found.map((y) => (
        <li key={y.name} className="rounded-xl border border-stone-200 p-3">
          <p className="font-semibold text-[#6d1f2b]">{t(y.name)}</p>
          <p className="mt-1">{t(y.why, y.values)}</p>
          <p className="mt-1 text-stone-600">{t(y.meaning)}</p>
        </li>
      ))}
    </ul>
  );
}
