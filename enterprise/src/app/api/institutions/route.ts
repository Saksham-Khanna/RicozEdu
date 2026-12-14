import { and, desc, eq, ilike, or, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { academicSessions, institutions } from "@/db/schema";
import { createUserAccount, institutionCodeFrom } from "@/lib/server/accounts";
import { pageMeta, paging, parseBody, ok, route } from "@/lib/server/http";
import { email, institutionBase, logActivity, name } from "@/lib/server/services";

export const dynamic = "force-dynamic";

export const GET = route(["super_admin"], async (c) => {
  const { page, limit, offset } = paging(c.query);
  const search = c.query.get("search")?.trim();
  const status = c.query.get("status");
  const where = and(
    search ? or(ilike(institutions.name, `%${search}%`), ilike(institutions.code, `%${search}%`)) : undefined,
    status ? eq(institutions.status, status) : undefined,
  );
  const [{ total }] = await db.select({ total: sql<number>`count(*)::int` }).from(institutions).where(where);
  const rows = await db
    .select({
      id: institutions.id,
      name: institutions.name,
      code: institutions.code,
      type: institutions.type,
      city: institutions.city,
      country: institutions.country,
      email: institutions.email,
      status: institutions.status,
      plan: institutions.plan,
      subscriptionEnds: institutions.subscriptionEnds,
      createdAt: institutions.createdAt,
      students: sql<number>`(select count(*)::int from students s where s.institution_id = ${institutions.id})`,
      teachers: sql<number>`(select count(*)::int from teachers t where t.institution_id = ${institutions.id})`,
      courses: sql<number>`(select count(*)::int from courses co where co.institution_id = ${institutions.id})`,
    })
    .from(institutions)
    .where(where)
    .orderBy(desc(institutions.createdAt))
    .limit(limit)
    .offset(offset);
  return ok(rows, pageMeta(total, page, limit));
});

export const POST = route(["super_admin"], async (c) => {
  const b = await parseBody(
    c.req,
    z.object({
      ...institutionBase,
      plan: z.enum(["trial", "standard", "premium"]).default("trial"),
      adminName: name.optional(),
      adminEmail: email.optional(),
      adminPassword: z.string().min(8).optional().or(z.literal("")),
    }),
  );
  const [inst] = await db
    .insert(institutions)
    .values({
      name: b.name,
      code: institutionCodeFrom(b.name),
      type: b.type,
      email: b.email,
      phone: b.phone,
      address: b.address,
      city: b.city,
      country: b.country,
      website: b.website,
      plan: b.plan,
      subscriptionEnds: new Date(Date.now() + (b.plan === "trial" ? 30 : 365) * 86400_000),
    })
    .returning();
  const y = new Date().getFullYear();
  await db.insert(academicSessions).values({
    institutionId: inst.id,
    name: `${y}/${y + 1}`,
    startDate: `${y}-01-01`,
    endDate: `${y}-12-31`,
    isCurrent: true,
  });
  let credentials: { email: string; password: string } | null = null;
  if (b.adminEmail && b.adminName) {
    const r = await createUserAccount({
      institutionId: inst.id,
      email: b.adminEmail,
      name: b.adminName,
      role: "institution_admin",
      password: b.adminPassword || null,
    });
    credentials = { email: b.adminEmail, password: r.plainPassword };
  }
  await logActivity(c.user, "Institution created", "institution", inst.name, inst.id);
  return ok({ institution: inst, credentials }, undefined, 201);
});
