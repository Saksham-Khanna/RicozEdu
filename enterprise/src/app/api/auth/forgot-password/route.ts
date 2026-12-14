import crypto from "crypto";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { passwordResets, users } from "@/db/schema";
import { parseBody, publicRoute, rateLimit } from "@/lib/server/http";
import { email } from "@/lib/server/services";

export const POST = publicRoute(async (req) => {
  rateLimit(req, "forgot", 5, 10 * 60_000);
  const { email: addr } = await parseBody(req, z.object({ email }));
  const [u] = await db.select().from(users).where(eq(users.email, addr)).limit(1);
  const generic = { message: "If that email is registered, a reset link has been issued." };
  if (!u || u.status !== "active") return generic;
  const token = crypto.randomBytes(32).toString("hex");
  await db.insert(passwordResets).values({
    userId: u.id,
    tokenHash: crypto.createHash("sha256").update(token).digest("hex"),
    expiresAt: new Date(Date.now() + 60 * 60_000),
  });
  const path = `/reset-password?token=${token}`;
  // No SMTP transport configured -> surface the link directly (development mode mailer).
  if (!process.env.SMTP_HOST) return { ...generic, resetPath: path, devMode: true };
  console.log(`[mail] password reset link for ${addr}: ${path}`);
  return generic;
});
