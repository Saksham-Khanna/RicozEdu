import { and, desc, eq, ilike, inArray, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { departments, students, users } from "@/db/schema";
import { inst, ok, pageMeta, paging, parseBody, route } from "@/lib/server/http";
import { createStudent, studentBody } from "@/lib/server/people";
import { studentScope } from "@/lib/server/scope";
import { logActivity } from "@/lib/server/services";

export const dynamic = "force-dynamic";

export const GET = route(["institution_admin", "teacher", "parent", "student"], async (c) => {
  const instId = inst(c);
  const { page, limit, offset } = paging(c.query);
  const search = c.query.get("search")?.trim();
  const status = c.query.get("status");
  const dept = Number(c.query.get("departmentId")) || null;
  const course = Number(c.query.get("courseId")) || null;
  const scope = await studentScope(c.user);
  const where = and(
    eq(students.institutionId, instId),
    scope ? inArray(students.id, scope) : undefined,
    search
      ? or(ilike(users.name, `%${search}%`), ilike(students.studentCode, `%${search}%`), ilike(users.email, `%${search}%`))
      : undefined,
    status ? eq(students.status, status) : undefined,
    dept ? eq(students.departmentId, dept) : undefined,
    course
      ? sql`exists (select 1 from enrolments e where e.student_id = ${students.id} and e.course_id = ${course} and e.status = 'enrolled')`
      : undefined,
  );
  const base = db
    .select({ total: sql<number>`count(*)::int` })
    .from(students)
    .innerJoin(users, eq(users.id, students.userId))
    .where(where);
  const [{ total }] = await base;
  const rows = await db
    .select({
      id: students.id,
      studentCode: students.studentCode,
      name: users.name,
      email: users.email,
      phone: users.phone,
      status: students.status,
      gender: students.gender,
      departmentId: students.departmentId,
      department: departments.name,
      admissionDate: students.admissionDate,
      guardianName: students.guardianName,
      courses: sql<number>`(select count(*)::int from enrolments e where e.student_id = ${students.id} and e.status = 'enrolled')`,
      attendancePct: sql<number | null>`(select round(100.0 * count(*) filter (where a.status in ('present','late')) / nullif(count(*),0))::int from attendance a where a.student_id = ${students.id})`,
    })
    .from(students)
    .innerJoin(users, eq(users.id, students.userId))
    .leftJoin(departments, eq(departments.id, students.departmentId))
    .where(where)
    .orderBy(desc(students.id))
    .limit(limit)
    .offset(offset);
  return ok(rows, pageMeta(total, page, limit));
});

export const POST = route(["institution_admin"], async (c) => {
  const instId = inst(c);
  const body = await parseBody(c.req, studentBody);
  const r = await createStudent(instId, body);
  await logActivity(c.user, "Student registered", "student", `${body.name} (${r.credentials.studentCode})`);
  return ok(r, undefined, 201);
});
