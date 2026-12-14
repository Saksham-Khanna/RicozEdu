import { eq, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { institutions, users } from "@/db/schema";
import { ApiError, idParam, parseBody, route, type Ctx } from "@/lib/server/http";
import { institutionBase, logActivity } from "@/lib/server/services";

export const dynamic = "force-dynamic";

function access(c: Ctx) {
  const id = idParam(c);
  if (c.user.role === "institution_admin" && c.user.institutionId !== id) {
    throw new ApiError(403, "You can only access your own institution");
  }
  return id;
}

export const GET = route(["super_admin", "institution_admin"], async (c) => {
  const id = access(c);
  const [inst] = await db.select().from(institutions).where(eq(institutions.id, id));
  if (!inst) throw new ApiError(404, "Institution not found");
  const admins = await db
    .select({ id: users.id, name: users.name, email: users.email, status: users.status, lastLoginAt: users.lastLoginAt })
    .from(users)
    .where(sql`${users.institutionId} = ${id} and ${users.role} = 'institution_admin'`);
  return { ...inst, admins };
});

export const PUT = route(["super_admin", "institution_admin"], async (c) => {
  const id = access(c);
  const isSuper = c.user.role === "super_admin";
  const b = await parseBody(
    c.req,
    z.object({
      ...institutionBase,
      status: z.enum(["active", "suspended", "pending"]).optional(),
      plan: z.enum(["trial", "standard", "premium"]).optional(),
      subscriptionEnds: z.string().nullish(),
      attendanceThreshold: z.coerce.number().int().min(0).max(100).optional(),
      passPercentage: z.coerce.number().int().min(1).max(100).optional(),
      gradingScheme: z.enum(["letter", "percentage", "gpa"]).optional(),
    }),
  );
  const patch: Partial<typeof institutions.$inferInsert> = {
    name: b.name,
    type: b.type,
    email: b.email,
    phone: b.phone,
    address: b.address,
    city: b.city,
    country: b.country,
    website: b.website,
    attendanceThreshold: b.attendanceThreshold,
    passPercentage: b.passPercentage,
    gradingScheme: b.gradingScheme,
    updatedAt: new Date(),
  };
  if (isSuper) {
    if (b.status) patch.status = b.status;
    if (b.plan) patch.plan = b.plan;
    if (b.subscriptionEnds) patch.subscriptionEnds = new Date(b.subscriptionEnds);
  }
  const [row] = await db.update(institutions).set(patch).where(eq(institutions.id, id)).returning();
  if (!row) throw new ApiError(404, "Institution not found");
  await logActivity(c.user, b.status ? `Institution ${b.status}` : "Institution updated", "institution", row.name, id);
  return row;
});

/** Suspends or reactivates an institution (platform operators only). */
export const PATCH = route(["super_admin"], async (c) => {
  const id = idParam(c);
  const { status } = await parseBody(c.req, z.object({ status: z.enum(["active", "suspended"]) }));
  const [row] = await db.update(institutions).set({ status, updatedAt: new Date() }).where(eq(institutions.id, id)).returning();
  if (!row) throw new ApiError(404, "Institution not found");
  await logActivity(c.user, status === "suspended" ? "Institution suspended" : "Institution reactivated", "institution", row.name, id);
  return row;
});
