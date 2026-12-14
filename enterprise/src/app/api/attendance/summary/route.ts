import { and, asc, eq, gte, inArray, lte, sql } from "drizzle-orm";
import { db } from "@/db";
import { attendance, institutions, students, users } from "@/db/schema";
import { inst, route } from "@/lib/server/http";
import { courseScope, studentScope } from "@/lib/server/scope";

export const dynamic = "force-dynamic";

/** Attendance percentages per student plus a per-day series for charts. */
export const GET = route("any", async (c) => {
  const instId = inst(c);
  const courseId = Number(c.query.get("courseId")) || null;
  const studentId = Number(c.query.get("studentId")) || null;
  const from = c.query.get("from");
  const to = c.query.get("to");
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
  );
  const [inRow] = await db.select({ t: institutions.attendanceThreshold }).from(institutions).where(eq(institutions.id, instId));
  const byStudent = await db
    .select({
      studentId: students.id,
      studentCode: students.studentCode,
      name: users.name,
      present: sql<number>`count(*) filter (where ${attendance.status} = 'present')::int`,
      late: sql<number>`count(*) filter (where ${attendance.status} = 'late')::int`,
      absent: sql<number>`count(*) filter (where ${attendance.status} = 'absent')::int`,
      total: sql<number>`count(*)::int`,
    })
    .from(attendance)
    .innerJoin(students, eq(students.id, attendance.studentId))
    .innerJoin(users, eq(users.id, students.userId))
    .where(where)
    .groupBy(students.id, students.studentCode, users.name)
    .orderBy(asc(users.name))
    .limit(300);
  const byDay = await db
    .select({
      date: attendance.date,
      present: sql<number>`count(*) filter (where ${attendance.status} = 'present')::int`,
      late: sql<number>`count(*) filter (where ${attendance.status} = 'late')::int`,
      absent: sql<number>`count(*) filter (where ${attendance.status} = 'absent')::int`,
    })
    .from(attendance)
    .where(where)
    .groupBy(attendance.date)
    .orderBy(asc(attendance.date))
    .limit(120);
  const totals = byDay.reduce((a, d) => ({ present: a.present + d.present, late: a.late + d.late, absent: a.absent + d.absent }), { present: 0, late: 0, absent: 0 });
  const all = totals.present + totals.late + totals.absent;
  return {
    threshold: inRow?.t ?? 75,
    overall: { ...totals, total: all, pct: all ? Math.round(((totals.present + totals.late) / all) * 100) : null },
    byStudent: byStudent.map((s) => ({ ...s, pct: s.total ? Math.round(((s.present + s.late) / s.total) * 100) : 0 })),
    byDay,
  };
});
