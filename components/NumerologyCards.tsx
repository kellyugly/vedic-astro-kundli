"use client";

/**
 * NumerologyCards
 * ---------------------------------------------------------------------------
 * Glowing neon cards for Vedic numerology computed from the birth date:
 *   - Mulank   (Psychic number)
 *   - Bhagyank (Destiny number)
 *
 * Pure presentation; numbers come from `@/lib/numerology`.
 * ---------------------------------------------------------------------------
 */

import { useMemo } from "react";
import {
  calculateNumerology,
  numberMeaning,
  type BirthDateInput,
} from "@/lib/numerology";

export interface NumerologyCardsProps {
  /** Birth date, e.g. "YYYY-MM-DD". */
  date: BirthDateInput | null;
  /** Extra classes on the root element. */
  className?: string;
}

/** Single glowing neon number card. */
function NeonCard({
  title,
  subtitle,
  number,
  planet,
  keyword,
  accent,
  sum,
}: {
  title: string;
  subtitle: string;
  number: number;
  planet: string;
  keyword: string;
  accent: "cyan" | "violet" | "gold";
  sum?: number;
}) {
  return (
    <div className={`neon-card neon-${accent}`} role="group" aria-label={`${title} ${number}`}>
      <div className="relative z-10 flex items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-zinc-400">
            {subtitle}
          </span>
          <span className="text-sm font-medium text-zinc-200">{title}</span>
        </div>
        <span className={`neon-badge neon-${accent}`} aria-hidden>
          ✦
        </span>
      </div>

      <div className="relative z-10 mt-3 flex items-end gap-3">
        <span className={`neon-number neon-${accent}`}>{number}</span>
        <span className="mb-1 flex flex-col gap-0.5">
          <span className="text-xs font-medium text-zinc-300">{planet}</span>
          {typeof sum === "number" ? (
            <span className="text-[11px] text-zinc-500 tabular-nums">sum {sum}</span>
          ) : null}
        </span>
      </div>

      <p className="relative z-10 mt-2 text-xs leading-relaxed text-zinc-400">{keyword}</p>
    </div>
  );
}

export function NumerologyCards({ date, className }: NumerologyCardsProps) {
  const result = useMemo(() => {
    if (!date) return null;
    try {
      return calculateNumerology(date);
    } catch {
      return null;
    }
  }, [date]);

  if (!result) {
    return (
      <div className={["grid grid-cols-1 gap-4 sm:grid-cols-2", className].filter(Boolean).join(" ")}>
        <div className="neon-card neon-cyan opacity-50">
          <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-zinc-400">Psychic</span>
          <span className="text-sm font-medium text-zinc-300">Mulank</span>
          <div className="neon-number neon-cyan mt-3">—</div>
          <p className="mt-2 text-xs text-zinc-500">Enter a valid birth date.</p>
        </div>
        <div className="neon-card neon-violet opacity-50">
          <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-zinc-400">Destiny</span>
          <span className="text-sm font-medium text-zinc-300">Bhagyank</span>
          <div className="neon-number neon-violet mt-3">—</div>
          <p className="mt-2 text-xs text-zinc-500">Enter a valid birth date.</p>
        </div>
      </div>
    );
  }

  const mulankInfo = numberMeaning(result.mulank);
  const bhagyankInfo = numberMeaning(result.bhagyank);

  return (
    <div className={["grid grid-cols-1 gap-4 sm:grid-cols-2", className].filter(Boolean).join(" ")}>
      <NeonCard
        title="Mulank"
        subtitle="Psychic Number"
        number={result.mulank}
        planet={result.mulankPlanet}
        keyword={mulankInfo.keyword}
        accent="cyan"
        sum={result.mulankSum}
      />
      <NeonCard
        title="Bhagyank"
        subtitle="Destiny Number"
        number={result.bhagyank}
        planet={result.bhagyankPlanet}
        keyword={bhagyankInfo.keyword}
        accent="violet"
        sum={result.bhagyankSum}
      />
    </div>
  );
}

export default NumerologyCards;
