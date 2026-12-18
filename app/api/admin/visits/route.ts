import { NextRequest } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { recentVisits, storeConfigured } from "@/lib/visit-store";

const same = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

/** GET /api/admin/visits (Authorization: Bearer <ADMIN_PASSWORD>): the recent visits, for the owner's page. */
export async function GET(request: NextRequest): Promise<Response> {
  const password = process.env.ADMIN_PASSWORD;
  if (!password) return Response.json({ error: "not_set_up", setup: "password" }, { status: 503 });
  const given = (request.headers.get("authorization") ?? "").replace(/^Bearer /, "");
  if (!same(given, password)) return Response.json({ error: "wrong_password" }, { status: 401 });
  if (!storeConfigured()) return Response.json({ error: "not_set_up", setup: "database" }, { status: 503 });
  try {
    return Response.json({ visits: await recentVisits(15000) }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ error: "store_unreachable" }, { status: 502 });
  }
}
