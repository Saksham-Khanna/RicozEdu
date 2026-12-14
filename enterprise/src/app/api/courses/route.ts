import { and, desc, eq, ilike, inArray, or, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { academicSessions, courses, departments, teachers, users } from "@/db/schema";
import { assertTeacher, assertSession } from "@/lib/server/guards";
import { inst, ok, pageMeta, paging, parseBody, route } from "@/lib/server/http";
import { assertDepartment } from "@/lib/server/people";
import { courseScope } from "@/lib/server/scope";
import { logActivity, optId, optStr } from "@/lib/server/services";

export const dynamic = "force-dynamic";

const courseSchema = z.object({
  code: z.string().trim().toUpperCase().min(2, "Code is required").max(20),
  name: z.string().trim().min(2, "Name is required").max(150),
  description: optStr,
  credits: z.coerce.number().int().min(0).max(30).default(3),
  capacity: z.coerce.number().int().min(1).max(5000).default(60),
  departmentId: optId,
  teacherId: optId,
  sessionId: optId,
  scheduleDays: optStr,
  startTime: optStr,
  endTime: optStr,
  room: optStr,
  status: z.enum(["draft", "active", "archived"]).default("active"),
});

export const GET = route("any", async (c) => {
  const instId = inst(c);
  const { page, limit, offset } = paging(c.query);
  const search = c.query.get("search")?.trim();
  const status = c.query.get("status");
  const dept = Number(c.query.get("departmentId")) || null;
  const all = c.query.get("all") === "1";
  const scope = await courseScope(c.user);
  const where = and(
    eq(courses.institutionId, instId),
    scope ? inArray(courses.id, scope) : undefined,
    search ? or(ilike(courses.name, `%${search}%`), ilike(courses.code, `%${search}%`)) : undefined,
    status ? eq(courses.status, status) : undefined,
    dept ? eq(courses.departmentId, dept) : undefined,
  );
  const [{ total }] = await db.select({ total: sql<number>`count(*)::int` }).from(courses).where(where);
  const q = db
    .select({
      id: courses.id,
      code: courses.code,
      name: courses.name,
      description: courses.description,
      credits: courses.credits,
      capacity: courses.capacity,
      status: courses.status,
      scheduleDays: courses.scheduleDays,
      startTime: courses.startTime,
      endTime: courses.endTime,
      room: courses.room,
      departmentId: courses.departmentId,
      department: departments.name,
      teacherId: courses.teacherId,
      teacher: users.name,
      sessionId: courses.sessionId,
      session: academicSessions.name,
      students: sql<number>`(select count(*)::int from enrolments e where e.course_id = ${courses.id} and e.status = 'enrolled')`,
      progress: sql<number>`coalesce((select round(100.0 * count(*) filter (where sb.progress = 'completed') / nullif(count(*),0))::int from subjects sb where sb.course_id = ${courses.id}), 0)`,
    })
    .from(courses)
    .leftJoin(departments, eq(departments.id, courses.departmentId))
    .leftJoin(teachers, eq(teachers.id, courses.teacherId))
    .leftJoin(users, eq(users.id, teachers.userId))
    .leftJoin(academicSessions, eq(academicSessions.id, courses.sessionId))
    .where(where)
    .orderBy(desc(courses.id));
  const rows = all ? await q.limit(500) : await q.limit(limit).offset(offset);
  return ok(rows, pageMeta(total, all ? 1 : page, all ? 500 : limit));
});

export const POST = route(["institution_admin"], async (c) => {
  const instId = inst(c);
  const b = await parseBody(c.req, courseSchema);
  await assertDepartment(instId, b.departmentId);
  await assertTeacher(instId, b.teacherId);
  await assertSession(instId, b.sessionId);
  const [row] = await db.insert(courses).values({ ...b, institutionId: instId }).returning();
  await logActivity(c.user, "Course created", "course", `${b.code} — ${b.name}`);
  return ok(row, undefined, 201);
});
