import { and, desc, eq, gte, inArray, lte, sql } from "drizzle-orm";
import { db } from "@/db";
import { attendance, courses, students, users } from "@/db/schema";
import { inst, ok, pageMeta, paging, route } from "@/lib/server/http";
import { courseScope, studentScope } from "@/lib/server/scope";

export const dynamic = "force-dynamic";

/** Attendance history (student-wise / class-wise) with date filtering, scoped by role. */
export const GET = route("any", async (c) => {
  const instId = inst(c);
  const { page, limit, offset } = paging(c.query, 15);
  const courseId = Number(c.query.get("courseId")) || null;
  const studentId = Number(c.query.get("studentId")) || null;
  const from = c.query.get("from");
  const to = c.query.get("to");
  const status = c.query.get("status");
  const sScope = await studentScope(c.user);
  const cScope = await courseScope(c.user);
  const where = and(
    eq(attendance.institutionId, instId),
    sScope ? inArray(attendance.studentId, sScope) : undefined,
    cScope ? inArray(attendance.courseId, cScope) : undefined,
    courseId ? eq(attendance.courseId, courseId) : undefined,
    studentId ? eq(attendance.studentId, studentId) : undefined,
    from ? gte(attendance.date, from) : undefined,
    to ? lte(attendance.date, to) : undefined,
    status ? eq(attendance.status, status) : undefined,
  );
  const [{ total }] = await db.select({ total: sql<number>`count(*)::int` }).from(attendance).where(where);
  const rows = await db
    .select({
      id: attendance.id,
      date: attendance.date,
      status: attendance.status,
      remarks: attendance.remarks,
      courseId: courses.id,
      course: courses.name,
      courseCode: courses.code,
      studentId: students.id,
      studentCode: students.studentCode,
      student: users.name,
    })
    .from(attendance)
    .innerJoin(courses, eq(courses.id, attendance.courseId))
    .innerJoin(students, eq(students.id, attendance.studentId))
    .innerJoin(users, eq(users.id, students.userId))
    .where(where)
    .orderBy(desc(attendance.date), desc(attendance.id))
    .limit(limit)
    .offset(offset);
  return ok(rows, pageMeta(total, page, limit));
});
