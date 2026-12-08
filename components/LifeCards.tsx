"use client";

import { useT } from "@/lib/i18n";
import type { LifeCard, Verdict } from "@/lib/life";

const TONE: Record<Verdict, string> = {
  Strong: "bg-emerald-100 text-emerald-900",
  Supportive: "bg-emerald-100 text-emerald-900",
  Good: "bg-emerald-100 text-emerald-900",
  Steady: "bg-stone-200 text-stone-800",
  Mixed: "bg-amber-100 text-amber-900",
  "Needs care": "bg-rose-100 text-rose-900",
  "Needs patience": "bg-rose-100 text-rose-900",
};

export function VerdictChip({ verdict }: { verdict: Verdict }) {
  const { t } = useT();
  return <span className={`inline-block rounded-2xl px-2.5 py-1 text-center text-xs font-semibold leading-tight sm:px-3 ${TONE[verdict]}`}>{t(verdict)}</span>;
}

export function LifeCards({ cards }: { cards: LifeCard[] }) {
  const { t } = useT();
  return (
    <ul className="grid gap-3 md:grid-cols-2">
      {cards.map((card) => (
        <li key={card.title + String(card.titleValues?.n ?? "")} className="break-inside-avoid rounded-xl border border-[#d9c7a0] bg-white/60 p-4 text-sm leading-6 text-stone-700">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-serif text-lg font-semibold text-[#6d1f2b]">{t(card.title, card.titleValues)}</p>
            {card.verdict ? <VerdictChip verdict={card.verdict} /> : null}
          </div>
          {card.parts.map((part, i) => (
            <div key={i} className="mt-2">
              {part.label ? <p className="font-semibold text-stone-900">{t(part.label, part.labelValues)}</p> : null}
              <p>{t(part.text, part.values)}</p>
            </div>
          ))}
          {card.help ? (
            <p className="mt-3 rounded-lg bg-orange-50 p-3">
              <strong>{t("What helps")}:</strong> {t(card.help)}
            </p>
          ) : null}
          <p className="mt-3 border-t border-stone-200 pt-2 text-xs leading-5 text-stone-500">
            {t("From your chart:")} {card.basis.map((line) => t(line.text, line.values)).join(" ")}
          </p>
        </li>
      ))}
    </ul>
  );
}
