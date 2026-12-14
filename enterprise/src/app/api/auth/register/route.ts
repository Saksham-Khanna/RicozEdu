import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { academicSessions, institutions } from "@/db/schema";
import { setSessionCookie, signToken } from "@/lib/server/auth";
import { createUserAccount, institutionCodeFrom } from "@/lib/server/accounts";
import { parseBody, publicRoute, rateLimit } from "@/lib/server/http";
import { email, logActivity, name, optStr, password } from "@/lib/server/services";

/** Self-service onboarding of a new institution together with its first administrator. */
export const POST = publicRoute(async (req) => {
  rateLimit(req, "register", 5, 10 * 60_000);
  const b = await parseBody(
    req,
    z.object({
      institutionName: z.string().trim().min(3, "Institution name is required").max(150),
      institutionType: z.enum(["school", "college", "university", "institute"]).default("college"),
      country: optStr,
      adminName: name,
      email,
      password,
    }),
  );
  const [inst] = await db
    .insert(institutions)
    .values({
      name: b.institutionName,
      code: institutionCodeFrom(b.institutionName),
      type: b.institutionType,
      country: b.country,
      email: b.email,
      status: "active",
      plan: "trial",
      subscriptionEnds: new Date(Date.now() + 30 * 86400_000),
    })
    .returning();
  const { user } = await createUserAccount({
    institutionId: inst.id,
    email: b.email,
    name: b.adminName,
    role: "institution_admin",
    password: b.password,
  }).catch(async (e) => {
    await db.delete(institutions).where(eq(institutions.id, inst.id));
    throw e;
  });
  const y = new Date().getFullYear();
  await db.insert(academicSessions).values({
    institutionId: inst.id,
    name: `${y}/${y + 1}`,
    startDate: `${y}-01-01`,
    endDate: `${y}-12-31`,
    isCurrent: true,
  });
  await logActivity(user, "Institution registered", "institution", inst.name, inst.id);
  await setSessionCookie(await signToken(user.id));
  return { id: user.id, role: user.role };
});
