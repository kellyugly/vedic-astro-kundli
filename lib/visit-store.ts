/**
 * The visit log: a short list kept in an Upstash Redis database (free plan, added from Vercel's
 * Marketplace). Server only. Without the database settings nothing is stored.
 */

const URL_KEYS = ["UPSTASH_REDIS_REST_URL", "KV_REST_API_URL"];
const TOKEN_KEYS = ["UPSTASH_REDIS_REST_TOKEN", "KV_REST_API_TOKEN"];
const KEY = "visits";
const KEEP = 20000;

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
