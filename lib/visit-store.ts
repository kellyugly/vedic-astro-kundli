/**
 * The visit log: a short list kept in an Upstash Redis database (free plan, added from Vercel's
 * Marketplace). Server only. Without the database settings nothing is stored.
 */

const URL_KEYS = ["UPSTASH_REDIS_REST_URL", "KV_REST_API_URL"];
const TOKEN_KEYS = ["UPSTASH_REDIS_REST_TOKEN", "KV_REST_API_TOKEN"];
const KEY = "visits";
const KEEP = 40000;

const setting = (names: string[]) => names.map((n) => process.env[n]).find(Boolean);

export const storeConfigured = () => Boolean(setting(URL_KEYS) && setting(TOKEN_KEYS));

export interface Visit {
  /** Epoch milliseconds. */
  t: number;
  /** Anonymous visitor code: a one-way hash of connection and browser, never the address itself. */
  v: string;
  path: string;
  lang: string;
  country: string;
  region: string;
  city: string;
  device: string;
  os: string;
  browser: string;
  ref: string;
  /** Kind of record: a page view (absent) or the time a page stayed in view. */
  k?: "leave";
  /** Anonymous code kept in the visitor's browser; the same device keeps it across visits. */
  d?: string;
  /** Browser session code. */
  sid?: string;
  /** First visit from this browser. */
  nw?: boolean;
  /** How many separate visits this browser has made (counted once per browser session). */
  vn?: number;
  /** Model code reported by the device (Android) and a friendly name worked out from it. */
  model?: string;
  name?: string;
  osv?: string;
  bv?: string;
  /** Screen "WxH@ratio" and the window size. */
  scr?: string;
  vp?: string;
  tz?: string;
  bl?: string;
  net?: string;
  mem?: number;
  cores?: number;
  touch?: boolean;
  /** Opened as an installed app (home screen or the Android app). */
  pwa?: boolean;
  utm?: string;
  zip?: string;
  /** Seconds the page was in view (leave records). */
  secs?: number;
}

async function call(commands: (string | number)[][]) {
  const base = setting(URL_KEYS)!;
  const response = await fetch(`${base}/pipeline`, {
    method: "POST",
    headers: { Authorization: `Bearer ${setting(TOKEN_KEYS)}`, "Content-Type": "application/json" },
    body: JSON.stringify(commands),
    signal: AbortSignal.timeout(4000),
  });
  if (!response.ok) throw new Error(`Visit store answered ${response.status}.`);
  return (await response.json()) as { result: unknown }[];
}

export async function saveVisit(visit: Visit): Promise<void> {
  if (!storeConfigured()) return;
  await call([["LPUSH", KEY, JSON.stringify(visit)], ["LTRIM", KEY, 0, KEEP - 1]]);
}

export async function recentVisits(count: number): Promise<Visit[]> {
  if (!storeConfigured()) return [];
  const [answer] = await call([["LRANGE", KEY, 0, count - 1]]);
  return (answer.result as string[]).map((line) => JSON.parse(line) as Visit);
}

/** Wrong-password attempts from one connection in the last 15 minutes (a code made from the address, never the address). */
export async function failedAttempts(who: string): Promise<number> {
  if (!storeConfigured()) return 0;
  const [answer] = await call([["GET", `adminfail:${who}`]]);
  return Number(answer.result ?? 0);
}

export async function noteFailedAttempt(who: string): Promise<void> {
  if (!storeConfigured()) return;
  await call([["INCR", `adminfail:${who}`], ["EXPIRE", `adminfail:${who}`, 900]]);
}
