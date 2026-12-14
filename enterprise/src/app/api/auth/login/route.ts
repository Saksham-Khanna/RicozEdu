import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { institutions, users } from "@/db/schema";
import { setSessionCookie, signToken } from "@/lib/server/auth";
import { ensureBootstrap } from "@/lib/server/bootstrap";
import { ApiError, parseBody, publicRoute, rateLimit } from "@/lib/server/http";
import { email } from "@/lib/server/services";

export const dynamic = "force-dynamic";

export const POST = publicRoute(async (req) => {
  rateLimit(req, "login", 15, 60_000);
  await ensureBootstrap();
  const body = await parseBody(req, z.object({ email, password: z.string().min(1, "Password is required") }));
  const [row] = await db
    .select({ u: users, instStatus: institutions.status })
    .from(users)
    .leftJoin(institutions, eq(institutions.id, users.institutionId))
    .where(eq(users.email, body.email))
    .limit(1);
  const valid = row ? await bcrypt.compare(body.password, row.u.passwordHash) : false;
  if (!row || !valid) throw new ApiError(401, "Invalid email or password");
  if (row.u.status !== "active") throw new ApiError(403, "This account has been suspended");
  if (row.u.institutionId && row.instStatus === "suspended") {
    throw new ApiError(403, "Your institution's account is suspended. Please contact RicozEdu support.");
  }
  await db.update(users).set({ lastLoginAt: new Date() }).where(eq(users.id, row.u.id));
  await setSessionCookie(await signToken(row.u.id));
  return { id: row.u.id, name: row.u.name, role: row.u.role };
});
