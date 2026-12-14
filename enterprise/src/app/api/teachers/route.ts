import { and, desc, eq, ilike, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { departments, teachers, users } from "@/db/schema";
import { inst, ok, pageMeta, paging, parseBody, route } from "@/lib/server/http";
import { createTeacher, teacherBody } from "@/lib/server/people";
import { logActivity } from "@/lib/server/services";

export const dynamic = "force-dynamic";

export const GET = route(["institution_admin", "teacher"], async (c) => {
  const instId = inst(c);
  const { page, limit, offset } = paging(c.query, 10);
  const search = c.query.get("search")?.trim();
  const status = c.query.get("status");
  const dept = Number(c.query.get("departmentId")) || null;
  const where = and(
    eq(teachers.institutionId, instId),
    search
      ? or(ilike(users.name, `%${search}%`), ilike(teachers.employeeCode, `%${search}%`), ilike(users.email, `%${search}%`))
      : undefined,
    status ? eq(teachers.employmentStatus, status) : undefined,
    dept ? eq(teachers.departmentId, dept) : undefined,
  );
  const [{ total }] = await db
    .select({ total: sql<number>`count(*)::int` })
    .from(teachers)
    .innerJoin(users, eq(users.id, teachers.userId))
    .where(where);
  const rows = await db
    .select({
      id: teachers.id,
      employeeCode: teachers.employeeCode,
      name: users.name,
      email: users.email,
      phone: users.phone,
      departmentId: teachers.departmentId,
      department: departments.name,
      qualification: teachers.qualification,
      specialization: teachers.specialization,
      experienceYears: teachers.experienceYears,
      employmentStatus: teachers.employmentStatus,
      joinDate: teachers.joinDate,
      courses: sql<number>`(select count(*)::int from courses co where co.teacher_id = ${teachers.id})`,
    })
    .from(teachers)
    .innerJoin(users, eq(users.id, teachers.userId))
    .leftJoin(departments, eq(departments.id, teachers.departmentId))
    .where(where)
    .orderBy(desc(teachers.id))
    .limit(limit)
    .offset(offset);
  return ok(rows, pageMeta(total, page, limit));
});

export const POST = route(["institution_admin"], async (c) => {
  const instId = inst(c);
  const body = await parseBody(c.req, teacherBody);
  const r = await createTeacher(instId, body);
  await logActivity(c.user, "Teacher registered", "teacher", `${body.name} (${r.credentials.employeeCode})`);
  return ok(r, undefined, 201);
});
