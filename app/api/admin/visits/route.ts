import { NextRequest } from "next/server";
import { createHash, timingSafeEqual } from "node:crypto";
import { failedAttempts, noteFailedAttempt, recentVisits, storeConfigured } from "@/lib/visit-store";

const same = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));
const MAX_WRONG = 8;

/** GET /api/admin/visits (Authorization: Bearer <ADMIN_PASSWORD>): the recent visits, for the owner's page. Too many wrong tries from one connection lock it out for 15 minutes. */
export async function GET(request: NextRequest): Promise<Response> {
  const password = process.env.ADMIN_PASSWORD;
  if (!password) return Response.json({ error: "not_set_up", setup: "password" }, { status: 503 });
  if (!storeConfigured()) return Response.json({ error: "not_set_up", setup: "database" }, { status: 503 });
  const ip = (request.headers.get("x-forwarded-for") ?? "").split(",")[0].trim();
  const who = createHash("sha256").update(`${password}|${ip}`).digest("hex").slice(0, 16);
  try {
    if ((await failedAttempts(who)) >= MAX_WRONG) return Response.json({ error: "locked" }, { status: 429 });
    const given = (request.headers.get("authorization") ?? "").replace(/^Bearer /, "");
    if (!same(given, password)) {
      await noteFailedAttempt(who);
      return Response.json({ error: "wrong_password" }, { status: 401 });
    }
    return Response.json({ visits: await recentVisits(15000) }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ error: "store_unreachable" }, { status: 502 });
  }
}
