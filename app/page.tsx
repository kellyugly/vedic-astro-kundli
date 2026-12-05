"use client";

import { useMemo, useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";
import { KundliChart } from "@/components/KundliChart";
import { KundliDetails } from "@/components/KundliDetails";
import { BirthPlaceSearch, type BirthPlace } from "@/components/BirthPlaceSearch";
import type { BirthRecord } from "@/lib/birth-record";
import { NumerologyCards } from "@/components/NumerologyCards";
import type { Kundli, SiderealPlanet } from "@/lib/vedic-math";

/** Response shape of POST /api/kundli. */
interface KundliApiResponse extends Kundli {
  ok?: boolean;
  kundli?: Kundli;
  error?: string;
  /** Birth record echoed back by /api/kundli. */
  birth?: BirthRecord;
  birthRecord?: BirthRecord;
}

interface BirthForm {
  name: string;
  date: string;
  time: string;
}

const EMPTY_FORM: BirthForm = {
  name: "",
  date: "",
  time: "",
};

/** Build 12 house descriptors from the ascendant sign (house 1 = Lagna sign). */
function buildHouses(ascendantSignIndex: number) {
  const asc = Number.isFinite(ascendantSignIndex) ? ascendantSignIndex : 0;
  return Array.from({ length: 12 }, (_, h) => ({
    house: h + 1,
    signIndex: (((asc + h) % 12) + 12) % 12,
  }));
}

function formatDegrees(value: number): string {
  if (!Number.isFinite(value)) return "—";
  return `${value.toFixed(2)}°`;
}

export default function Home() {
  const [form, setForm] = useState<BirthForm>(EMPTY_FORM);
  const [place, setPlace] = useState<BirthPlace | null>(null);
  const [kundli, setKundli] = useState<Kundli | null>(null);
  /** Birth record with place label + administrative hierarchy + timezone. */
  const [birthRecord, setBirthRecord] = useState<BirthRecord | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const planets: SiderealPlanet[] = kundli?.planets ?? [];

  const houses = useMemo(
    () => buildHouses(kundli?.ascendant?.signIndex ?? 0),
    [kundli],
  );

  // Numerology needs only a valid calendar date.
  const numerologyDate = useMemo(() => (form.date ? form.date : null), [form.date]);

  function updateField<K extends keyof BirthForm>(key: K, value: BirthForm[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function onCalculate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (!form.date) {
      setError("Please enter a birth date.");
      return;
    }
    if (!place) {
      setError("Please search and select a birth place.");
      return;
    }

    const lat = place.latitude;
    const lon = place.longitude;

    setLoading(true);
    try {
      // `time` is LOCAL civil time at the birth place. The UTC offset is
      // auto-calculated server-side from the exact 6-dp coordinates +
      // birth instant (IANA timezone, daylight-saving aware).
      const localTime = form.time || null;

      const response = await fetch("/api/kundli", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name,
          date: form.date,
          time: localTime,
          lat,
          lon,
          // Auto-calculated timezone (from exact coordinates) for the record.
          timezone: place.timezone || undefined,
          hasDaylightSaving: place.hasDaylightSaving,
          // Hyper-local precision: Place Label + Administrative Hierarchy.
          placeLabel: place.placeLabel ?? place.label,
          administrativeHierarchy: place.administrativeHierarchy,
          place: {
            placeLabel: place.placeLabel ?? place.label,
            administrativeHierarchy: place.administrativeHierarchy,
            latitude: lat,
            longitude: lon,
            timezone: place.timezone,
          },
        }),
      });

      const payload = (await response.json()) as KundliApiResponse;
      if (!response.ok) {
        throw new Error(payload.error ?? `Request failed with status ${response.status}.`);
      }

      const data: Kundli = payload.kundli ?? payload;
      setKundli(data);
      setBirthRecord(payload.birth ?? payload.birthRecord ?? null);
    } catch (err) {
      setKundli(null);
      setBirthRecord(null);
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  const displayName = form.name || place?.label || "";

  return (
    <div className="min-h-screen text-zinc-100">
      <div className="mx-auto w-full max-w-[1500px] px-4 py-6 sm:px-6 lg:px-8">
        <div className="grid gap-6 lg:grid-cols-[288px_minmax(0,1fr)]">
          {/* ---------------- Sidebar ---------------- */}
          <aside className="glass glass-edge flex flex-col gap-6 p-5 lg:sticky lg:top-6 lg:h-[calc(100vh-3rem)]">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400/90 to-violet-500/90 text-zinc-950 shadow-lg shadow-cyan-500/20">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <circle cx="12" cy="12" r="9" />
                  <path d="M12 3v18M3 12h18M5.6 5.6l12.8 12.8M18.4 5.6 5.6 18.4" opacity="0.5" />
                </svg>
              </div>
              <div className="flex flex-col">
                <span className="text-sm font-semibold tracking-tight text-zinc-100">Vedic Astro</span>
                <span className="text-xs text-zinc-500">Kundli Dashboard</span>
              </div>
            </div>

            <nav className="flex flex-col gap-1 text-sm" aria-label="Sections">
              {[
                { label: "Birth Chart", icon: "◇", active: true },
                { label: "Numerology", icon: "✦", active: false },
                { label: "Planets", icon: "◎", active: false },
              ].map((item) => (
                <a
                  key={item.label}
                  href={`#${item.label.toLowerCase().replace(/\s+/g, "-")}`}
                  className={[
                    "flex items-center gap-3 rounded-xl px-3 py-2 transition",
                    item.active
                      ? "bg-white/[0.06] text-zinc-100 ring-1 ring-white/10"
                      : "text-zinc-400 hover:bg-white/[0.04] hover:text-zinc-200",
                  ].join(" ")}
                >
                  <span aria-hidden className={item.active ? "text-cyan-300" : "text-zinc-500"}>{item.icon}</span>
                  {item.label}
                </a>
              ))}

              {/* Kundli Matching (Gun Milan) — separate route */}
              <Link
                href="/matching"
                className="flex items-center gap-3 rounded-xl px-3 py-2 text-zinc-400 transition hover:bg-white/[0.04] hover:text-zinc-200"
              >
                <span aria-hidden className="text-zinc-500">♡</span>
                Kundli Matching
              </Link>
            </nav>

            {/* System panel */}
            <div className="mt-auto flex flex-col gap-3 rounded-xl border border-white/[0.07] bg-black/20 p-4">
              <div className="flex items-center justify-between text-xs">
                <span className="text-zinc-400">Zodiac</span>
                <span className="font-medium text-zinc-200">Sidereal</span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-zinc-400">Ayanamsa</span>
                <span className="font-medium text-zinc-200">Lahiri</span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-zinc-400">Houses</span>
                <span className="font-medium text-zinc-200">Whole-sign</span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-zinc-400">Geocoder</span>
                <span className="font-medium text-zinc-200">Photon / OSM</span>
              </div>
              <div className="flex items-center gap-2 pt-1">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
                </span>
                <span className="text-xs text-zinc-400">Engine ready</span>
              </div>
            </div>
          </aside>

          {/* ---------------- Main ---------------- */}
          <main className="flex min-w-0 flex-col gap-6">
            {/* Header */}
            <header className="glass glass-edge flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
              <div className="flex flex-col gap-1">
                <h1 className="text-xl font-semibold tracking-tight text-zinc-50 sm:text-2xl">
                  <span className="text-gradient">{displayName ? `${displayName}'s Kundli` : "Birth Chart"}</span>
                </h1>
                <p className="text-sm text-zinc-400">
                  Sidereal (Lahiri) Vedic chart · North / South Indian styles · numerology
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-zinc-300">
                  {kundli?.ascendant?.sign ? `Lagna · ${kundli.ascendant.sign}` : "Lagna · —"}
                </span>
                <span className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-zinc-300">
                  {kundli?.ayanamsa?.name ?? "Lahiri"} · {formatDegrees(kundli?.ayanamsa?.value ?? NaN)}
                </span>
              </div>
            </header>

            {/* Form */}
            <section id="birth-chart" className="glass glass-edge p-5 sm:p-6">
              <form onSubmit={onCalculate} noValidate className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="flex flex-col gap-1.5 text-sm sm:col-span-2">
                  <span className="font-medium text-zinc-300">Name</span>
                  <input
                    type="text"
                    name="name"
                    value={form.name}
                    onChange={(e) => updateField("name", e.target.value)}
                    placeholder="e.g. Asha Patel"
                    className="rounded-xl border border-white/10 bg-black/30 px-3 py-2.5 text-zinc-100 placeholder-zinc-500 outline-none transition focus:border-cyan-400/60 focus:ring-2 focus:ring-cyan-400/25"
                  />
                </label>

                <label className="flex flex-col gap-1.5 text-sm">
                  <span className="font-medium text-zinc-300">Date of Birth</span>
                  <input
                    type="date"
                    name="date"
                    value={form.date}
                    onChange={(e) => updateField("date", e.target.value)}
                    className="rounded-xl border border-white/10 bg-black/30 px-3 py-2.5 text-zinc-100 outline-none transition focus:border-cyan-400/60 focus:ring-2 focus:ring-cyan-400/25 [color-scheme:dark]"
                  />
                </label>

                <label className="flex flex-col gap-1.5 text-sm">
                  <span className="font-medium text-zinc-300">
                    Time <span className="text-zinc-500">(local time at birth place · timezone auto-detected from coordinates)</span>
                  </span>
                  <input
                    type="time"
                    name="time"
                    value={form.time}
                    onChange={(e) => updateField("time", e.target.value)}
                    className="rounded-xl border border-white/10 bg-black/30 px-3 py-2.5 text-zinc-100 outline-none transition focus:border-cyan-400/60 focus:ring-2 focus:ring-cyan-400/25 [color-scheme:dark]"
                  />
                </label>

                {/* Single Birth Place search bar (Photon / OpenStreetMap).
                    Selecting a result silently auto-fills latitude/longitude
                    for the API; no manual lat/lon boxes are rendered. */}
                <div className="sm:col-span-2">
                  <BirthPlaceSearch
                    label="Birth Place"
                    placeholder="Search village, town or city… e.g. Varanasi"
                    value={place}
                    onSelect={setPlace}
                    required
                  />
                  {/* Silently updated coordinates (not user-editable). */}
                  <input type="hidden" name="lat" value={place?.latitude ?? ""} readOnly />
                  <input type="hidden" name="lon" value={place?.longitude ?? ""} readOnly />
                </div>

                <div className="sm:col-span-2">
                  <button
                    type="submit"
                    disabled={loading}
                    className="group inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 to-violet-500 px-5 py-3 text-sm font-semibold text-zinc-950 shadow-lg shadow-cyan-500/20 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
                  >
                    {loading ? (
                      <>
                        <span className="h-4 w-4 animate-spin rounded-full border-2 border-zinc-950/30 border-t-zinc-950" aria-hidden />
                        Calculating…
                      </>
                    ) : (
                      <>Cast Kundli <span aria-hidden className="transition group-hover:translate-x-0.5">→</span></>
                    )}
                  </button>
                </div>
              </form>

              {error ? (
                <p role="alert" className="mt-4 rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-300">
                  {error}
                </p>
              ) : null}
            </section>

            {/* Numerology */}
            <section id="numerology" className="flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold uppercase tracking-[0.16em] text-zinc-400">Numerology</h2>
                <span className="text-xs text-zinc-500">Vedic · single-digit reduction</span>
              </div>
              <NumerologyCards date={numerologyDate} />
            </section>

            {/* Results */}
            {kundli ? (
              <section className="flex flex-col gap-6">
                {/* Chart */}
                <div id="chart" className="glass glass-edge flex flex-col items-center gap-3 p-5 sm:p-6">
                  <h2 className="text-lg font-semibold text-zinc-100">
                    {form.name ? `${form.name} — Kundli` : "Kundli"}
                  </h2>
                  <KundliChart
                    planets={planets}
                    houses={houses}
                    ascendantSignIndex={kundli.ascendant?.signIndex ?? 0}
                    title={form.name ? `${form.name} kundli` : "Kundli"}
                    size={460}
                    className="max-w-full text-zinc-200"
                  />
                  <p className="text-xs text-zinc-500">
                    Ascendant (Lagna): {kundli.ascendant?.sign ?? "—"} {formatDegrees(kundli.ascendant?.degreeInSign ?? NaN)} ·
                    Ayanamsa: {kundli.ayanamsa?.name ?? "Lahiri"} {formatDegrees(kundli.ayanamsa?.value ?? NaN)} ·{" "}
                    {kundli.date}
                    {place ? <> · {place.label}</> : null}
                  </p>
                  {/* Birth record: place label + administrative hierarchy + timezone */}
                  {birthRecord ? (
                    <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-zinc-500">
                      <span className="font-medium text-zinc-300">{birthRecord.placeLabel || place?.label || ""}</span>
                      {birthRecord.administrativeHierarchy?.tehsil ? (
                        <span>Tehsil · {birthRecord.administrativeHierarchy.tehsil}</span>
                      ) : null}
                      {birthRecord.timezone ? <span>{birthRecord.timezone}</span> : null}
                      {birthRecord.timezoneOffset ? <span>UTC{birthRecord.timezoneOffset}</span> : null}
                      {birthRecord.localTimeWithOffset ? <span className="tabular-nums">{birthRecord.localTimeWithOffset}</span> : null}
                    </div>
                  ) : null}
                </div>

                {/* Planet degrees table */}
                <div id="planets" className="glass glass-edge overflow-x-auto p-5 sm:p-6">
                  <h2 className="mb-4 text-lg font-semibold text-zinc-100">Planet Degrees</h2>
                  <table className="w-full border-collapse text-sm">
                    <thead>
                      <tr className="border-b border-white/10 text-left text-zinc-400">
                        <th className="px-3 py-2 font-medium">Planet</th>
                        <th className="px-3 py-2 font-medium">Sign</th>
                        <th className="px-3 py-2 font-medium">House</th>
                        <th className="px-3 py-2 font-medium text-right">Degree in Sign</th>
                        <th className="px-3 py-2 font-medium text-right">Longitude</th>
                        <th className="px-3 py-2 font-medium">Nakshatra</th>
                      </tr>
                    </thead>
                    <tbody>
                      {planets.map((planet) => {
                        const house = ((planet.signIndex - (kundli.ascendant?.signIndex ?? 0) + 12) % 12) + 1;
                        return (
                          <tr key={planet.name} className="border-b border-white/[0.06] last:border-0 hover:bg-white/[0.03]">
                            <td className="px-3 py-2 font-medium text-zinc-100">{planet.name}</td>
                            <td className="px-3 py-2 text-zinc-300">{planet.sign}</td>
                            <td className="px-3 py-2 text-zinc-400">{house}</td>
                            <td className="px-3 py-2 text-right tabular-nums text-cyan-300">
                              {formatDegrees(planet.degreeInSign)}
                            </td>
                            <td className="px-3 py-2 text-right tabular-nums text-zinc-300">
                              {formatDegrees(planet.longitude)}
                            </td>
                            <td className="px-3 py-2 text-zinc-400">{planet.nakshatra}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Detailed reading */}
                <div className="rounded-2xl bg-[#fbf7ee] p-4 text-stone-800 sm:p-6">
                  <h2 className="mb-3 font-serif text-xl font-semibold text-[#6d1f2b]">Your detailed Kundli</h2>
                  <KundliDetails
                    kundli={kundli}
                    name={birthRecord?.name ?? form.name}
                    birthDate={birthRecord?.date ?? null}
                    timeKnown={Boolean(birthRecord?.time)}
                  />
                </div>
              </section>
            ) : null}
          </main>
        </div>
      </div>
    </div>
  );
}
