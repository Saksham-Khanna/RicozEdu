import { and, asc, eq, inArray, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { attendance, enrolments, institutions, parentStudents, students, users } from "@/db/schema";
import { ApiError, inst, ok, parseBody, route } from "@/lib/server/http";
import { requireCourse } from "@/lib/server/scope";
import { logActivity, notifyUsers, reqDate, reqId } from "@/lib/server/services";

export const dynamic = "force-dynamic";

/** Class roster with the attendance already recorded for the given date. */
export const GET = route(["institution_admin", "teacher"], async (c) => {
  const instId = inst(c);
  const courseId = Number(c.query.get("courseId"));
  const date = c.query.get("date") ?? "";
  if (!courseId || !/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new ApiError(400, "courseId and date are required");
  await requireCourse(c.user, courseId, "write");
  const rows = await db
    .select({
      studentId: students.id,
      studentCode: students.studentCode,
      name: users.name,
      status: attendance.status,
      remarks: attendance.remarks,
    })
    .from(enrolments)
    .innerJoin(students, eq(students.id, enrolments.studentId))
    .innerJoin(users, eq(users.id, students.userId))
    .leftJoin(
      attendance,
      and(eq(attendance.studentId, students.id), eq(attendance.courseId, courseId), eq(attendance.date, date)),
    )
    .where(and(eq(enrolments.courseId, courseId), eq(enrolments.status, "enrolled"), eq(enrolments.institutionId, instId)))
    .orderBy(asc(users.name));
  return rows;
});

/** Saves (upserts) a whole class sheet for a day and raises alerts where needed. */
export const POST = route(["institution_admin", "teacher"], async (c) => {
  const instId = inst(c);
  const b = await parseBody(
    c.req,
    z.object({
      courseId: reqId,
      date: reqDate,
      records: z
        .array(z.object({ studentId: reqId, status: z.enum(["present", "absent", "late"]), remarks: z.string().max(300).nullish() }))
        .min(1, "No attendance records supplied")
        .max(1000),
    }),
  );
  if (b.date > new Date(Date.now() + 86400_000).toISOString().slice(0, 10)) throw new ApiError(422, "Attendance cannot be marked for a future date");
  const course = await requireCourse(c.user, b.courseId, "write");
  const enrolled = await db
    .select({ id: enrolments.studentId })
    .from(enrolments)
    .where(and(eq(enrolments.courseId, b.courseId), eq(enrolments.status, "enrolled")));
  const allowed = new Set(enrolled.map((e) => e.id));
  const records = b.records.filter((r) => allowed.has(r.studentId));
  if (!records.length) throw new ApiError(422, "None of the students are enrolled in this course");

  await db
    .insert(attendance)
    .values(
      records.map((r) => ({
        institutionId: instId,
        courseId: b.courseId,
        studentId: r.studentId,
        date: b.date,
        status: r.status,
        remarks: r.remarks || null,
        markedBy: c.user.id,
      })),
    )
    .onConflictDoUpdate({
      target: [attendance.courseId, attendance.studentId, attendance.date],
      set: { status: sql`excluded.status`, remarks: sql`excluded.remarks`, markedBy: c.user.id },
    });

  // Attendance alerts: students under the institution threshold for this course
  const [i] = await db.select({ t: institutions.attendanceThreshold }).from(institutions).where(eq(institutions.id, instId));
  const ids = records.map((r) => r.studentId);
  const pct = await db
    .select({
      studentId: attendance.studentId,
      pct: sql<number>`round(100.0 * count(*) filter (where status in ('present','late')) / count(*))::int`,
      total: sql<number>`count(*)::int`,
    })
    .from(attendance)
    .where(and(eq(attendance.courseId, b.courseId), inArray(attendance.studentId, ids)))
    .groupBy(attendance.studentId);
  const low = pct.filter((p) => p.total >= 3 && p.pct < i.t);
  const todayAbsent = records.filter((r) => r.status === "absent").map((r) => r.studentId);
  const alertIds = [...new Set([...low.map((l) => l.studentId), ...todayAbsent])];
  if (alertIds.length) {
    const people = await db
      .select({ id: students.id, userId: students.userId })
      .from(students)
      .where(inArray(students.id, alertIds));
    const parents = await db.select().from(parentStudents).where(inArray(parentStudents.studentId, alertIds));
    for (const p of people) {
      const lowEntry = low.find((l) => l.studentId === p.id);
      const absent = todayAbsent.includes(p.id);
      const recipients = [p.userId, ...parents.filter((x) => x.studentId === p.id).map((x) => x.parentUserId)];
      await notifyUsers(instId, recipients, {
        type: "attendance",
        title: lowEntry ? "Attendance below threshold" : "Marked absent",
        message: lowEntry
          ? `Attendance in ${course.code} is ${lowEntry.pct}%, below the required ${i.t}%.`
          : `Marked absent in ${course.code} on ${b.date}.`,
        link: "/attendance",
      });
    }
  }
  await logActivity(c.user, "Attendance marked", "attendance", `${course.code} · ${b.date} · ${records.length} students`);
  return ok({ saved: records.length, alerts: alertIds.length });
});

