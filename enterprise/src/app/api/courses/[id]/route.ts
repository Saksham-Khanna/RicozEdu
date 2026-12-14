import { and, asc, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import {
  academicSessions,
  assignments,
  courses,
  departments,
  enrolments,
  examinations,
  materials,
  students,
  subjects,
  teachers,
  users,
} from "@/db/schema";
import { assertSession, assertTeacher } from "@/lib/server/guards";
import { ApiError, idParam, inst, parseBody, route } from "@/lib/server/http";
import { assertDepartment } from "@/lib/server/people";
import { requireCourse } from "@/lib/server/scope";
import { logActivity, notifyUsers, optId, optStr } from "@/lib/server/services";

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
  const id = idParam(c);
  await requireCourse(c.user, id, "read");
  const [course] = await db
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
    })
    .from(courses)
    .leftJoin(departments, eq(departments.id, courses.departmentId))
    .leftJoin(teachers, eq(teachers.id, courses.teacherId))
    .leftJoin(users, eq(users.id, teachers.userId))
    .leftJoin(academicSessions, eq(academicSessions.id, courses.sessionId))
    .where(and(eq(courses.id, id), eq(courses.institutionId, instId)));

  const subs = await db.select().from(subjects).where(eq(subjects.courseId, id)).orderBy(asc(subjects.orderNo), asc(subjects.id));
  const canSeeRoster = c.user.role === "institution_admin" || c.user.role === "teacher";
  const roster = canSeeRoster
    ? await db
        .select({
          studentId: students.id,
          studentCode: students.studentCode,
          name: users.name,
          email: users.email,
          status: enrolments.status,
          attendancePct: sql<number | null>`(select round(100.0 * count(*) filter (where a.status in ('present','late')) / nullif(count(*),0))::int from attendance a where a.student_id = ${students.id} and a.course_id = ${id})`,
        })
        .from(enrolments)
        .innerJoin(students, eq(students.id, enrolments.studentId))
        .innerJoin(users, eq(users.id, students.userId))
        .where(eq(enrolments.courseId, id))
        .orderBy(asc(users.name))
    : [];
  const cnt = async (t: typeof assignments | typeof examinations | typeof materials) => {
    const [r] = await db.select({ n: sql<number>`count(*)::int` }).from(t).where(eq(t.courseId, id));
    return r.n;
  };
  const counts = { assignments: await cnt(assignments), exams: await cnt(examinations), materials: await cnt(materials) };
  return { ...course, subjects: subs, roster, counts };
});

export const PUT = route(["institution_admin"], async (c) => {
  const instId = inst(c);
  const id = idParam(c);
  const existing = await requireCourse(c.user, id, "write");
  const b = await parseBody(c.req, courseSchema);
  await assertDepartment(instId, b.departmentId);
  await assertTeacher(instId, b.teacherId);
  await assertSession(instId, b.sessionId);
  const [row] = await db.update(courses).set(b).where(eq(courses.id, id)).returning();
  if (b.teacherId && b.teacherId !== existing.teacherId) {
    const [t] = await db.select({ userId: teachers.userId }).from(teachers).where(eq(teachers.id, b.teacherId));
    if (t) {
      await notifyUsers(instId, [t.userId], {
        type: "system",
        title: "New course assigned",
        message: `You have been assigned to ${b.code} — ${b.name}.`,
        link: `/courses/${id}`,
      });
    }
  }
  await logActivity(c.user, "Course updated", "course", `${b.code} — ${b.name}`);
  return row;
});

export const DELETE = route(["institution_admin"], async (c) => {
  const id = idParam(c);
  const course = await requireCourse(c.user, id, "write");
  await db.delete(courses).where(eq(courses.id, id));
  await logActivity(c.user, "Course deleted", "course", `${course.code} — ${course.name}`);
  if (!course) throw new ApiError(404, "Course not found");
  return { deleted: true };
});
