import { asc, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { departments } from "@/db/schema";
import { inst, ok, parseBody, route } from "@/lib/server/http";
import { logActivity, optStr } from "@/lib/server/services";

export const dynamic = "force-dynamic";

const deptSchema = z.object({
  name: z.string().trim().min(2, "Name is required").max(120),
  code: z.string().trim().toUpperCase().min(2, "Code is required").max(12),
  headName: optStr,
  description: optStr,
});

export const GET = route(["institution_admin", "teacher"], async (c) => {
  const instId = inst(c);
  return db
    .select({
      id: departments.id,
      name: departments.name,
      code: departments.code,
      headName: departments.headName,
      description: departments.description,
      students: sql<number>`(select count(*)::int from students s where s.department_id = ${departments.id})`,
      teachers: sql<number>`(select count(*)::int from teachers t where t.department_id = ${departments.id})`,
      courses: sql<number>`(select count(*)::int from courses co where co.department_id = ${departments.id})`,
    })
    .from(departments)
    .where(eq(departments.institutionId, instId))
    .orderBy(asc(departments.name));
});

export const POST = route(["institution_admin"], async (c) => {
  const instId = inst(c);
  const b = await parseBody(c.req, deptSchema);
  const [row] = await db.insert(departments).values({ ...b, institutionId: instId }).returning();
  await logActivity(c.user, "Department created", "department", b.name);
  return ok(row, undefined, 201);
});
