import { and, asc, desc, eq, gte, inArray, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { courses, examinations } from "@/db/schema";
import { inst, ok, pageMeta, paging, parseBody, route } from "@/lib/server/http";
import { courseScope, requireCourse } from "@/lib/server/scope";
import { logActivity, notifyCourseAudience, optStr, reqDate, reqId } from "@/lib/server/services";
import { todayISO } from "@/lib/shared";

export const dynamic = "force-dynamic";

export const GET = route("any", async (c) => {
  const instId = inst(c);
  const { page, limit, offset } = paging(c.query);
  const courseId = Number(c.query.get("courseId")) || null;
  const status = c.query.get("status");
  const upcoming = c.query.get("upcoming") === "1";
  const scope = await courseScope(c.user);
  const where = and(
    eq(examinations.institutionId, instId),
    scope ? inArray(examinations.courseId, scope) : undefined,
    courseId ? eq(examinations.courseId, courseId) : undefined,
    status ? eq(examinations.status, status) : undefined,
    upcoming ? gte(examinations.examDate, todayISO()) : undefined,
  );
  const [{ total }] = await db.select({ total: sql<number>`count(*)::int` }).from(examinations).where(where);
  const rows = await db
    .select({
      id: examinations.id,
      title: examinations.title,
      type: examinations.type,
      examDate: examinations.examDate,
      totalMarks: examinations.totalMarks,
      status: examinations.status,
      description: examinations.description,
      courseId: courses.id,
      course: courses.name,
      courseCode: courses.code,
      graded: sql<number>`(select count(*)::int from results r where r.exam_id = ${examinations.id})`,
    })
    .from(examinations)
    .innerJoin(courses, eq(courses.id, examinations.courseId))
    .where(where)
    .orderBy(upcoming ? asc(examinations.examDate) : desc(examinations.examDate))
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
      type: z.enum(["quiz", "midterm", "final", "practical"]).default("midterm"),
      examDate: reqDate,
      totalMarks: z.coerce.number().int().min(1).max(1000).default(100),
      description: optStr,
    }),
  );
  const course = await requireCourse(c.user, b.courseId, "write");
  const [row] = await db.insert(examinations).values({ ...b, institutionId: instId, createdBy: c.user.id }).returning();
  await notifyCourseAudience(instId, course.id, {
    type: "exam",
    title: "Examination announced",
    message: `${b.title} for ${course.code} is scheduled on ${b.examDate}.`,
    link: `/exams/${row.id}`,
  });
  await logActivity(c.user, "Examination created", "exam", `${b.title} (${course.code})`);
  return ok(row, undefined, 201);
});
