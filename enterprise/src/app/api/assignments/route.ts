import { and, asc, desc, eq, inArray, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { assignments, courses } from "@/db/schema";
import { inst, ok, pageMeta, paging, parseBody, route } from "@/lib/server/http";
import { courseScope, requireCourse, studentOf } from "@/lib/server/scope";
import { logActivity, notifyCourseAudience, optStr, reqDate, reqId } from "@/lib/server/services";
import { todayISO } from "@/lib/shared";

export const dynamic = "force-dynamic";

export const GET = route("any", async (c) => {
  const instId = inst(c);
  const { page, limit, offset } = paging(c.query);
  const courseId = Number(c.query.get("courseId")) || null;
  const upcoming = c.query.get("upcoming") === "1";
  const scope = await courseScope(c.user);
  const me = c.user.role === "student" ? await studentOf(c.user) : null;
  const where = and(
    eq(assignments.institutionId, instId),
    scope ? inArray(assignments.courseId, scope) : undefined,
    courseId ? eq(assignments.courseId, courseId) : undefined,
    upcoming ? sql`${assignments.dueDate} >= ${todayISO()}` : undefined,
  );
  const [{ total }] = await db.select({ total: sql<number>`count(*)::int` }).from(assignments).where(where);
  const rows = await db
    .select({
      id: assignments.id,
      title: assignments.title,
      description: assignments.description,
      resourceUrl: assignments.resourceUrl,
      dueDate: assignments.dueDate,
      maxMarks: assignments.maxMarks,
      courseId: courses.id,
      course: courses.name,
      courseCode: courses.code,
      submissions: sql<number>`(select count(*)::int from submissions s where s.assignment_id = ${assignments.id})`,
      toGrade: sql<number>`(select count(*)::int from submissions s where s.assignment_id = ${assignments.id} and s.status <> 'graded')`,
      enrolled: sql<number>`(select count(*)::int from enrolments e where e.course_id = ${assignments.courseId} and e.status = 'enrolled')`,
      mineStatus: me
        ? sql<string | null>`(select s.status from submissions s where s.assignment_id = ${assignments.id} and s.student_id = ${me.id})`
        : sql<string | null>`null`,
      mineMarks: me
        ? sql<string | null>`(select s.marks::text from submissions s where s.assignment_id = ${assignments.id} and s.student_id = ${me.id})`
        : sql<string | null>`null`,
    })
    .from(assignments)
    .innerJoin(courses, eq(courses.id, assignments.courseId))
    .where(where)
    .orderBy(upcoming ? asc(assignments.dueDate) : desc(assignments.dueDate))
    .limit(limit)
    .offset(offset);
  return ok(rows, pageMeta(total, page, limit));
});

export const POST = route(["institution_admin", "teacher"], async (c) => {
  const instId = inst(c);
  const b = await parseBody(
    c.req,
    z.object({
      courseId: reqId,
      title: z.string().trim().min(2, "Title is required").max(150),
      description: optStr,
      resourceUrl: z.string().trim().url("Enter a valid URL").nullish().or(z.literal("")).transform((v) => v || null),
      dueDate: reqDate,
      maxMarks: z.coerce.number().int().min(1).max(1000).default(100),
    }),
  );
  const course = await requireCourse(c.user, b.courseId, "write");
  const [row] = await db.insert(assignments).values({ ...b, institutionId: instId, createdBy: c.user.id }).returning();
  await notifyCourseAudience(
    instId,
    course.id,
    { type: "assignment", title: "New assignment", message: `${b.title} (${course.code}) is due on ${b.dueDate}.`, link: `/assignments/${row.id}` },
    false,
  );
  await logActivity(c.user, "Assignment created", "assignment", `${b.title} (${course.code})`);
  return ok(row, undefined, 201);
});
