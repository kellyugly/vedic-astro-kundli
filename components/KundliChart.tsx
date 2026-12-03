"use client";

/**
 * KundliChart
 * ---------------------------------------------------------------------------
 * Vedic Kundli chart rendered as SVG, in either style, with a built-in
 * toggle switch:
 *
 *   - North Indian (Diamond): fixed houses, signs rotate with the ascendant.
 *       outer square + two diagonals + inner diamond; house 1 (Lagna) is the
 *       top-center kite; houses run CLOCKWISE.
 *   - South Indian (Fixed Grid): signs are FIXED in a 4x4 grid (Aries in the
 *       2nd cell of the top row, clockwise); house 1 sits in the ascendant
 *       sign's cell; houses run CLOCKWISE; the centre 2x2 holds a caption.
 *
 * Planets are placed in the house whose sign matches the planet's sidereal
 * (Lahiri) sign — whole-sign houses, house 1 = ascendant sign.
 *
 * Layout (viewBox 0 0 100 100).
 *
 * Props:
 *   planets - list of planets (or a name -> planet record). Compatible with
 *             `SiderealPlanet` from `@/lib/vedic-math`; any object with at
 *             least `name` plus `signIndex` / `sign` / `longitude` works.
 *   houses  - 12 house descriptors. Accepts numbers (sign index per house),
 *             or objects `{ house?, signIndex?, sign?, planets? }`.
 *             When omitted, houses are derived from `ascendantSignIndex`
 *             (house 1 = ascendant sign, house N = ascendant + N - 1 mod 12).
 *   chartStyle / defaultStyle - "north" | "south". Uncontrolled by default;
 *             the on-chart toggle switch switches styles.
 *   showToggle - render the North/South toggle switch. Default true.
 * ---------------------------------------------------------------------------
 */

import { useMemo, useState } from "react";

/** A planet to place on the chart. */
export interface KundliPlanet {
  /** Body name, e.g. "Sun", "Moon", "Mars", "Rahu". */
  name: string;
  /** Sidereal zodiac sign index, 0 (Aries) .. 11 (Pisces). */
  signIndex?: number;
  /** Sidereal zodiac sign name (alternative to `signIndex`). */
  sign?: string;
  /** Sidereal longitude in degrees (fallback to derive sign). */
  longitude?: number;
  /** Sidereal longitude in degrees (alias; fallback to derive sign). */
  siderealLongitude?: number;
  /** Degrees within the sign, 0 .. 30 (displayed if present). */
  degreeInSign?: number;
  /** Explicit 1-based house override, 1 .. 12. */
  house?: number;
}

/** One house (bhava) of the chart. */
export interface KundliHouse {
  /** 1-based house number, 1 .. 12. */
  house?: number;
  /** Alias for `house`. */
  number?: number;
  /** Zodiac sign index occupying this house, 0 .. 11. */
  signIndex?: number;
  /** Zodiac sign name occupying this house (alternative to `signIndex`). */
  sign?: string;
  /** Planets explicitly assigned to this house. */
  planets?: Array<string | KundliPlanet>;
}

/** `houses` prop shape: 12 entries; numbers are interpreted as sign indices. */
export type KundliHouses = Array<KundliHouse | number>;

/** Chart style. */
export type KundliChartStyle = "north" | "south";

export interface KundliChartProps {
  /** Planets to place. Array, or record keyed by name. */
  planets: KundliPlanet[] | Record<string, KundliPlanet>;
  /** House/sign mapping (12 entries). Derived from ascendant when omitted. */
  houses?: KundliHouses | null;
  /** Sidereal sign index of the ascendant (Lagna), 0 .. 11. Default 0. */
  ascendantSignIndex?: number;
  /** Rendered width/height in px. Default 480. */
  size?: number;
  /** Optional chart title. */
  title?: string;
  /** Optional extra class names for the root element. */
  className?: string;
  /** Controlled chart style. When set, `defaultStyle` is ignored. */
  chartStyle?: KundliChartStyle;
  /** Initial style for uncontrolled usage. Default "north". */
  defaultStyle?: KundliChartStyle;
  /** Called when the user flips the style toggle. */
  onStyleChange?: (style: KundliChartStyle) => void;
  /** Render the North/South Indian toggle switch. Default true. */
  showToggle?: boolean;
}

/** Zodiac sign names, index 0 = Aries. */
export const ZODIAC_SIGNS: readonly string[] = [
  "Aries",
  "Taurus",
  "Gemini",
  "Cancer",
  "Leo",
  "Virgo",
  "Libra",
  "Scorpio",
  "Sagittarius",
  "Capricorn",
  "Aquarius",
  "Pisces",
];

const SIGN_COUNT = 12;
const HOUSE_COUNT = 12;

/** Verified 12-house North Indian tiling (viewBox 0..100). House 1 first, clockwise. */
const HOUSE_POLYGONS: ReadonlyArray<ReadonlyArray<readonly [number, number]>> = [
  // 1: top-center kite (Lagna)
  [[50, 0], [75, 25], [50, 50], [25, 25]],
  // 2: top-right triangle (top edge)
  [[100, 0], [50, 0], [75, 25]],
  // 3: right-upper triangle
  [[100, 50], [100, 0], [75, 25]],
  // 4: right kite
  [[50, 50], [75, 75], [100, 50], [75, 25]],
  // 5: right-lower triangle
  [[100, 100], [100, 50], [75, 75]],
  // 6: bottom-right triangle
  [[50, 100], [100, 100], [75, 75]],
  // 7: bottom-center kite
  [[75, 75], [50, 50], [25, 75], [50, 100]],
  // 8: bottom-left triangle
  [[0, 100], [50, 100], [25, 75]],
  // 9: left-lower triangle
  [[0, 50], [0, 100], [25, 75]],
  // 10: left kite
  [[50, 50], [25, 25], [0, 50], [25, 75]],
  // 11: left-upper triangle
  [[0, 0], [0, 50], [25, 25]],
  // 12: top-left triangle (top edge)
  [[50, 0], [0, 0], [25, 25]],
];

/**
 * South Indian fixed 4x4 grid. Signs are FIXED; houses rotate with lagna.
 * Order clockwise starting at Aries (top-center-left cell).
 * Entries: [signIndex, row, col]; center rows1-2/cols1-2 are the caption.
 */
const SOUTH_CELLS: ReadonlyArray<readonly [number, number, number]> = [
  [0, 0, 1], // Aries
  [1, 0, 2], // Taurus
  [2, 0, 3], // Gemini
  [3, 1, 3], // Cancer
  [4, 2, 3], // Leo
  [5, 3, 3], // Virgo
  [6, 3, 2], // Libra
  [7, 3, 1], // Scorpio
  [8, 3, 0], // Sagittarius
  [9, 2, 0], // Capricorn
  [10, 1, 0], // Aquarius
  [11, 0, 0], // Pisces
];

const SOUTH_CELL = 25;

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function mod12(n: number): number {
  return ((Math.floor(n) % SIGN_COUNT) + SIGN_COUNT) % SIGN_COUNT;
}

function normalizeSignName(name: string): string {
  return name.trim().toLowerCase();
}

/** Build a sign-name -> index lookup (full name + 3-letter abbrev + 1-based number). */
const SIGN_LOOKUP: ReadonlyMap<string, number> = (() => {
  const map = new Map<string, number>();
  ZODIAC_SIGNS.forEach((sign, index) => {
    map.set(normalizeSignName(sign), index);
    map.set(normalizeSignName(sign.slice(0, 3)), index);
    map.set(String(index + 1), index); // 1-based sign number
  });
  return map;
})();

function signIndexFromName(name: string): number | null {
  const hit = SIGN_LOOKUP.get(normalizeSignName(name));
  return hit === undefined ? null : hit;
}

/** Sidereal sign index (0..11) of a planet, or null when undeterminable. */
function planetSignIndex(planet: KundliPlanet): number | null {
  if (typeof planet.signIndex === "number" && Number.isFinite(planet.signIndex)) {
    return mod12(planet.signIndex);
  }
  if (typeof planet.sign === "string") {
    const fromName = signIndexFromName(planet.sign);
    if (fromName !== null) return fromName;
  }
  const lon =
    typeof planet.siderealLongitude === "number" && Number.isFinite(planet.siderealLongitude)
      ? planet.siderealLongitude
      : typeof planet.longitude === "number" && Number.isFinite(planet.longitude)
        ? planet.longitude
        : null;
  if (lon !== null) {
    const wrapped = ((lon % 360) + 360) % 360;
    return mod12(Math.floor(wrapped / 30));
  }
  return null;
}

/** Normalize the `planets` prop to a flat array. */
function normalizePlanets(
  planets: KundliPlanet[] | Record<string, KundliPlanet>,
): KundliPlanet[] {
  if (Array.isArray(planets)) return planets.filter((p): p is KundliPlanet => !!p && !!p.name);
  if (planets && typeof planets === "object") {
    return Object.entries(planets)
      .map(([name, p]) => ({ ...p, name: p?.name ?? name }))
      .filter((p) => !!p.name);
  }
  return [];
}

/** Sign index per house (house order preserved); house N+1 = (house N sign + 1) mod 12. */
function resolveHouseSigns(houses: KundliHouses | null | undefined, ascendantSignIndex: number): number[] {
  const signs = Array.from({ length: HOUSE_COUNT }, (_, h) => mod12(ascendantSignIndex + h));
  if (!Array.isArray(houses)) return signs;

  houses.forEach((entry, index) => {
    if (index >= HOUSE_COUNT) return;
    if (typeof entry === "number" && Number.isFinite(entry)) {
      // Position in array = house order; value = sign index.
      signs[index] = mod12(entry);
      return;
    }
    if (entry && typeof entry === "object") {
      const houseNumRaw =
        typeof entry.house === "number" ? entry.house : typeof entry.number === "number" ? entry.number : index + 1;
      const houseIndex = mod12(houseNumRaw - 1);
      let signIndex: number | null = null;
      if (typeof entry.signIndex === "number" && Number.isFinite(entry.signIndex)) {
        signIndex = mod12(entry.signIndex);
      } else if (typeof entry.sign === "string") {
        signIndex = signIndexFromName(entry.sign);
      }
      if (signIndex !== null) signs[houseIndex] = signIndex;
    }
  });

  return signs;
}

/** Ascendant sign index: explicit prop, else house 1's sign, else houses[0] number, else 0. */
function resolveAscendant(
  houses: KundliHouses | null | undefined,
  ascendantSignIndex: number | undefined,
): number {
  if (typeof ascendantSignIndex === "number" && Number.isFinite(ascendantSignIndex)) {
    return mod12(ascendantSignIndex);
  }
  if (Array.isArray(houses) && houses.length > 0) {
    const first = houses[0];
    if (typeof first === "number" && Number.isFinite(first)) return mod12(first);
    if (first && typeof first === "object") {
      if (typeof first.signIndex === "number" && Number.isFinite(first.signIndex)) return mod12(first.signIndex);
      if (typeof first.sign === "string") {
        const idx = signIndexFromName(first.sign);
        if (idx !== null) return idx;
      }
    }
  }
  return 0;
}

/** Polygon centroid. */
function centroid(poly: ReadonlyArray<readonly [number, number]>): [number, number] {
  let x = 0;
  let y = 0;
  for (const [px, py] of poly) {
    x += px;
    y += py;
  }
  return [x / poly.length, y / poly.length];
}

function pointsAttr(poly: ReadonlyArray<readonly [number, number]>): string {
  return poly.map(([x, y]) => `${x},${y}`).join(" ");
}

/** Planet display label. */
function labelFor(planet: KundliPlanet): string {
  return planet.name;
}

// ---------------------------------------------------------------------------
// Layout builder
// ---------------------------------------------------------------------------

interface ChartLayout {
  asc: number;
  houseSigns: number[];
  /** houseIndex (0..11) -> list of planet labels. */
  byHouse: string[][];
}

function buildLayout(
  planets: KundliPlanet[] | Record<string, KundliPlanet>,
  houses: KundliHouses | null | undefined,
  ascendantSignIndex: number | undefined,
): ChartLayout {
  const asc = resolveAscendant(houses, ascendantSignIndex);
  const houseSigns = resolveHouseSigns(houses, asc);
  const planetList = normalizePlanets(planets);

  const byHouse: string[][] = Array.from({ length: HOUSE_COUNT }, () => []);
  const placedNames = new Set<string>();

  // 1) Honor explicit assignments inside `houses[].planets`.
  if (Array.isArray(houses)) {
    houses.forEach((entry, index) => {
      if (!entry || typeof entry !== "object" || !Array.isArray(entry.planets)) return;
      const houseNumRaw =
        typeof entry.house === "number" ? entry.house : typeof entry.number === "number" ? entry.number : index + 1;
      const houseIndex = mod12(houseNumRaw - 1);
      for (const item of entry.planets) {
        if (typeof item === "string") {
          if (!item) continue;
          byHouse[houseIndex].push(item);
          placedNames.add(item);
        } else if (item && typeof item === "object" && item.name) {
          if (placedNames.has(item.name)) continue;
          byHouse[houseIndex].push(labelFor(item));
          placedNames.add(item.name);
        }
      }
    });
  }

  // 2) Place remaining planets by sign (or explicit house).
  const signToHouse = new Map<number, number>();
  houseSigns.forEach((signIndex, houseIndex) => {
    if (!signToHouse.has(signIndex)) signToHouse.set(signIndex, houseIndex);
  });

  for (const planet of planetList) {
    if (placedNames.has(planet.name)) continue; // already assigned via houses
    let houseIndex: number;
    if (typeof planet.house === "number" && Number.isFinite(planet.house)) {
      houseIndex = mod12(planet.house - 1);
    } else {
      const signIndex = planetSignIndex(planet);
      houseIndex = signIndex !== null ? (signToHouse.get(signIndex) ?? 0) : 0;
    }
    byHouse[houseIndex].push(labelFor(planet));
    placedNames.add(planet.name);
  }

  return { asc, houseSigns, byHouse };
}

/**
 * South-Indian placement is by SIGN, independent of house rotation. Build
 * signIndex -> planet labels. (Whole-sign houses share the same planet sets;
 * we re-bucket by sign for fixed cells.)
 */
function buildSignBuckets(
  planets: KundliPlanet[] | Record<string, KundliPlanet>,
  houses: KundliHouses | null | undefined,
  ascendantSignIndex: number | undefined,
): { asc: number; bySign: string[][] } {
  const { asc, houseSigns, byHouse } = buildLayout(planets, houses, ascendantSignIndex);
  const bySign: string[][] = Array.from({ length: SIGN_COUNT }, () => []);
  // Map each house's planets back to its sign cell.
  houseSigns.forEach((signIndex, houseIndex) => {
    bySign[signIndex].push(...byHouse[houseIndex]);
  });
  return { asc, bySign };
}

// ---------------------------------------------------------------------------
// Styles / toggle
// ---------------------------------------------------------------------------

const TOGGLE_OPTIONS: ReadonlyArray<{ value: KundliChartStyle; label: string }> = [
  { value: "north", label: "North Indian" },
  { value: "south", label: "South Indian" },
];

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function KundliChart({
  planets,
  houses,
  ascendantSignIndex,
  size = 480,
  title,
  className,
  chartStyle,
  defaultStyle = "north",
  onStyleChange,
  showToggle = true,
}: KundliChartProps) {
  const [internalStyle, setInternalStyle] = useState<KundliChartStyle>(defaultStyle);
  const style: KundliChartStyle = chartStyle ?? internalStyle;

  const layout = useMemo(
    () => buildLayout(planets, houses, ascendantSignIndex),
    [planets, houses, ascendantSignIndex],
  );
  const south = useMemo(
    () => buildSignBuckets(planets, houses, ascendantSignIndex),
    [planets, houses, ascendantSignIndex],
  );

  function setStyle(next: KundliChartStyle) {
    if (chartStyle === undefined) setInternalStyle(next);
    onStyleChange?.(next);
  }

  return (
    <div className={["kundli-chart flex w-full flex-col items-center gap-3", className].filter(Boolean).join(" ")}>
      {showToggle ? (
        <div
          role="group"
          aria-label="Chart style"
          className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-black/30 p-1 text-xs font-medium backdrop-blur-md"
        >
          {TOGGLE_OPTIONS.map((opt) => {
            const active = style === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => setStyle(opt.value)}
                className={[
                  "rounded-full px-3 py-1.5 transition",
                  active
                    ? "bg-gradient-to-r from-cyan-400/90 to-violet-500/90 text-zinc-950 shadow-lg shadow-cyan-500/20"
                    : "text-zinc-400 hover:text-zinc-100",
                ].join(" ")}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      ) : null}

      {style === "south" ? (
        <SouthIndianSvg
          size={size}
          title={title}
          asc={south.asc}
          bySign={south.bySign}
        />
      ) : (
        <NorthIndianSvg
          size={size}
          title={title}
          layout={layout}
        />
      )}
    </div>
  );
}

/* ---------------------------------------------------------------------------
 * North Indian SVG
 * ------------------------------------------------------------------------- */

function NorthIndianSvg({
  size,
  title,
  layout,
}: {
  size: number;
  title?: string;
  layout: ChartLayout;
}) {
  const { houseSigns, byHouse } = layout;
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 100 100"
      width={size}
      height={size}
      role="img"
      aria-label={title ? `${title} — North Indian kundli chart` : "North Indian kundli chart"}
      className="h-auto max-w-full"
      fill="none"
      stroke="currentColor"
      strokeWidth={0.5}
      strokeLinejoin="round"
    >
      {title ? <title>{title}</title> : null}

      {/* Frame */}
      <rect x={0.5} y={0.5} width={99} height={99} />

      {/* Houses */}
      {HOUSE_POLYGONS.map((poly, houseIndex) => {
        const [cx, cy] = centroid(poly);
        const names = byHouse[houseIndex];
        const signIndex = houseSigns[houseIndex];
        const signName = ZODIAC_SIGNS[signIndex] ?? "";

        // sign label anchored toward a polygon vertex, inset 22% toward centroid
        const anchorVertex = poly[0];
        const labelX = anchorVertex[0] + (cx - anchorVertex[0]) * 0.22;
        const labelY = anchorVertex[1] + (cy - anchorVertex[1]) * 0.22;

        // planet block centered on centroid
        const planetLineHeight = 2.6;
        const blockHeight = names.length * planetLineHeight;
        const planetStartY = cy - blockHeight / 2 + planetLineHeight * 0.75 + (names.length > 0 ? 1.2 : 0);

        return (
          <g key={houseIndex}>
            <polygon points={pointsAttr(poly)} />

            {/* house number (faint, classic small mark) */}
            <text
              x={labelX}
              y={labelY}
              fontSize={2}
              fill="currentColor"
              stroke="none"
              opacity={0.35}
              textAnchor="middle"
              dominantBaseline="central"
            >
              {houseIndex + 1}
            </text>

            {/* sign name */}
            <text
              x={labelX + 3.2}
              y={labelY}
              fontSize={2.2}
              fill="currentColor"
              stroke="none"
              opacity={0.55}
              textAnchor="start"
              dominantBaseline="central"
            >
              {signName}
            </text>

            {/* planets in this house/sign */}
            {names.map((name, i) => (
              <text
                key={`${name}-${i}`}
                x={cx}
                y={planetStartY + i * planetLineHeight}
                fontSize={2.8}
                fontWeight={600}
                fill="currentColor"
                stroke="none"
                textAnchor="middle"
                dominantBaseline="central"
              >
                {name}
              </text>
            ))}
          </g>
        );
      })}
    </svg>
  );
}

/* ---------------------------------------------------------------------------
 * South Indian SVG
 * ------------------------------------------------------------------------- */

function SouthIndianSvg({
  size,
  title,
  asc,
  bySign,
}: {
  size: number;
  title?: string;
  asc: number;
  bySign: string[][];
}) {
  const C = SOUTH_CELL; // cell size
  const ascendantSignName = ZODIAC_SIGNS[asc] ?? "";

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 100 100"
      width={size}
      height={size}
      role="img"
      aria-label={title ? `${title} — South Indian kundli chart` : "South Indian kundli chart"}
      className="h-auto max-w-full"
      fill="none"
      stroke="currentColor"
      strokeWidth={0.5}
      strokeLinejoin="round"
    >
      {title ? <title>{title}</title> : null}

      {/* Frame */}
      <rect x={0.5} y={0.5} width={99} height={99} />

      {/* Fixed sign cells (clockwise from Aries) */}
      {SOUTH_CELLS.map(([signIndex, row, col]) => {
        const x = col * C;
        const y = row * C;
        const names = bySign[signIndex] ?? [];
        const signName = ZODIAC_SIGNS[signIndex] ?? "";
        // house 1..12 from ascendant; houses run clockwise in sign order
        const houseNumber = mod12(signIndex - asc) + 1;
        const isLagna = houseNumber === 1;

        // planet block centered in lower part of cell
        const planetLineHeight = 2.6;
        const blockHeight = names.length * planetLineHeight;
        const cx = x + C / 2;
        const planetStartY = y + C / 2 + 1.5 - blockHeight / 2 + planetLineHeight * 0.75;

        return (
          <g key={signIndex}>
            <rect
              x={x}
              y={y}
              width={C}
              height={C}
              stroke={isLagna ? "#22d3ee" : "currentColor"}
              strokeWidth={isLagna ? 1 : 0.5}
            />

            {/* sign name (fixed), top-left */}
            <text
              x={x + 1.6}
              y={y + 4.4}
              fontSize={2.1}
              fill="currentColor"
              stroke="none"
              opacity={0.6}
              textAnchor="start"
              dominantBaseline="central"
            >
              {signName}
            </text>

            {/* house number */}
            <text
              x={x + C - 1.6}
              y={y + 4.4}
              fontSize={2}
              fill={isLagna ? "#22d3ee" : "currentColor"}
              stroke="none"
              opacity={isLagna ? 0.95 : 0.4}
              fontWeight={isLagna ? 700 : 400}
              textAnchor="end"
              dominantBaseline="central"
            >
              {houseNumber}
            </text>

            {/* Lagna marker */}
            {isLagna ? (
              <text
                x={x + 1.6}
                y={y + C - 2}
                fontSize={1.8}
                fill="#22d3ee"
                stroke="none"
                textAnchor="start"
                dominantBaseline="central"
              >
                Lagna
              </text>
            ) : null}

            {/* planets in this sign */}
            {names.map((name, i) => (
              <text
                key={`${name}-${i}`}
                x={cx}
                y={planetStartY + i * planetLineHeight + (isLagna ? 1.5 : 0)}
                fontSize={2.7}
                fontWeight={600}
                fill="currentColor"
                stroke="none"
                textAnchor="middle"
                dominantBaseline="central"
              >
                {name}
              </text>
            ))}
          </g>
        );
      })}

      {/* Center caption 2x2 */}
      <rect x={C} y={C} width={C * 2} height={C * 2} stroke="currentColor" strokeWidth={0.5} />
      {title ? (
        <text
          x={C * 2}
          y={C * 2 - 3.5}
          fontSize={2.4}
          fontWeight={600}
          fill="currentColor"
          stroke="none"
          textAnchor="middle"
          dominantBaseline="central"
        >
          {title.length > 18 ? `${title.slice(0, 17)}…` : title}
        </text>
      ) : null}
      <text
        x={C * 2}
        y={C * 2 + (title ? 1 : -1)}
        fontSize={2.2}
        fill="#22d3ee"
        stroke="none"
        textAnchor="middle"
        dominantBaseline="central"
      >
        Lagna
      </text>
      <text
        x={C * 2}
        y={C * 2 + (title ? 4.5 : 2.5)}
        fontSize={2.4}
        fontWeight={600}
        fill="currentColor"
        stroke="none"
        textAnchor="middle"
        dominantBaseline="central"
      >
        {ascendantSignName}
      </text>
    </svg>
  );
}

export default KundliChart;
