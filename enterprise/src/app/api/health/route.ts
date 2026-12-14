import { db } from "@/db";
import { sql } from "drizzle-orm";
import { ensureBootstrap } from "@/lib/server/bootstrap";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await db.execute(sql`select 1`);
  } catch {
    return Response.json({ ok: false }, { status: 500 });
  }
  // Seed the Super Admin (and optional demo tenants) on first start; never fail the healthcheck because of it.
  try {
    await ensureBootstrap();
  } catch {
    /* logged inside */
  }
  return Response.json({ ok: true });
}
