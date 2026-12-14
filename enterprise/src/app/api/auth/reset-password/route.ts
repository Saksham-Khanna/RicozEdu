import crypto from "crypto";
import { and, eq, gt, isNull } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { passwordResets, users } from "@/db/schema";
import { hashPassword } from "@/lib/server/accounts";
import { ApiError, parseBody, publicRoute, rateLimit } from "@/lib/server/http";
import { password } from "@/lib/server/services";

export const POST = publicRoute(async (req) => {
  rateLimit(req, "reset", 10, 10 * 60_000);
  const b = await parseBody(req, z.object({ token: z.string().min(10), password }));
  const hash = crypto.createHash("sha256").update(b.token).digest("hex");
  const [r] = await db
    .select()
    .from(passwordResets)
    .where(and(eq(passwordResets.tokenHash, hash), isNull(passwordResets.usedAt), gt(passwordResets.expiresAt, new Date())))
    .limit(1);
  if (!r) throw new ApiError(400, "This reset link is invalid or has expired");
  await db.update(users).set({ passwordHash: await hashPassword(b.password), updatedAt: new Date() }).where(eq(users.id, r.userId));
  await db.update(passwordResets).set({ usedAt: new Date() }).where(eq(passwordResets.id, r.id));
  return { message: "Password updated. You can now sign in." };
});
