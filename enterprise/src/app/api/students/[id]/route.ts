import { and, desc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  attendance,
  courses,
  departments,
  enrolments,
  examinations,
  results,
  students,
  users,
} from "@/db/schema";
import { idParam, inst, parseBody, route, ApiError } from "@/lib/server/http";
import { assertDepartment, studentBody } from "@/lib/server/people";
import { requireStudent } from "@/lib/server/scope";
import { logActivity } from "@/lib/server/services";

export const dynamic = "force-dynamic";

export const GET = route(["institution_admin", "teacher", "parent", "student"], async (c) => {
  const instId = inst(c);
  const id = idParam(c);
  await requireStudent(c.user, id);
  const [s] = await db
    .select({
      id: students.id,
      userId: students.userId,
      studentCode: students.studentCode,
      name: users.name,
      email: users.email,
      phone: users.phone,
      status: students.status,
      gender: students.gender,
      dateOfBirth: students.dateOfBirth,
      address: students.address,
      guardianName: students.guardianName,
      guardianPhone: students.guardianPhone,
      guardianEmail: students.guardianEmail,
      admissionDate: students.admissionDate,
      departmentId: students.departmentId,
      department: departments.name,
    })
    .from(students)
    .innerJoin(users, eq(users.id, students.userId))
    .leftJoin(departments, eq(departments.id, students.departmentId))
    .where(and(eq(students.id, id), eq(students.institutionId, instId)));

  const enrolled = await db
    .select({
      courseId: courses.id,
      code: courses.code,
      name: courses.name,
      status: enrolments.status,
      progress: sql<number>`coalesce((select round(100.0 * count(*) filter (where sb.progress = 'completed') / nullif(count(*),0))::int from subjects sb where sb.course_id = ${courses.id}), 0)`,
      attended: sql<number>`(select count(*)::int from attendance a where a.student_id = ${id} and a.course_id = ${courses.id} and a.status in ('present','late'))`,
      sessions: sql<number>`(select count(*)::int from attendance a where a.student_id = ${id} and a.course_id = ${courses.id})`,
    })
    .from(enrolments)
    .innerJoin(courses, eq(courses.id, enrolments.courseId))
    .where(eq(enrolments.studentId, id));

  const att = await db
    .select({
      present: sql<number>`count(*) filter (where status = 'present')::int`,
      late: sql<number>`count(*) filter (where status = 'late')::int`,
      absent: sql<number>`count(*) filter (where status = 'absent')::int`,
    })
    .from(attendance)
    .where(eq(attendance.studentId, id));

  const published = await db
    .select({
      id: results.id,
      examId: examinations.id,
      exam: examinations.title,
      type: examinations.type,
      course: courses.name,
      examDate: examinations.examDate,
      totalMarks: examinations.totalMarks,
      marks: results.marks,
      grade: results.grade,
      remarks: results.remarks,
    })
    .from(results)
    .innerJoin(examinations, eq(examinations.id, results.examId))
    .innerJoin(courses, eq(courses.id, examinations.courseId))
    .where(and(eq(results.studentId, id), eq(examinations.status, "published")))
    .orderBy(desc(examinations.examDate));

  const history = await db
    .select({ date: attendance.date, status: attendance.status, course: courses.name })
    .from(attendance)
    .innerJoin(courses, eq(courses.id, attendance.courseId))
    .where(eq(attendance.studentId, id))
    .orderBy(desc(attendance.date))
    .limit(30);

  return { ...s, enrolments: enrolled, attendance: att[0], results: published, attendanceHistory: history };
});

export const PUT = route(["institution_admin"], async (c) => {
  const instId = inst(c);
  const id = idParam(c);
  const s = await requireStudent(c.user, id);
  const b = await parseBody(c.req, studentBody.omit({ courseIds: true, createParentAccount: true, password: true }));
  await assertDepartment(instId, b.departmentId);
  await db.update(users).set({ name: b.name, phone: b.phone, email: b.email, updatedAt: new Date() }).where(eq(users.id, s.userId));
  await db
    .update(students)
    .set({
      departmentId: b.departmentId,
      dateOfBirth: b.dateOfBirth,
      gender: b.gender,
      address: b.address,
      guardianName: b.guardianName,
      guardianPhone: b.guardianPhone,
      guardianEmail: b.guardianEmail,
      admissionDate: b.admissionDate,
      status: b.status,
    })
    .where(eq(students.id, id));
  await logActivity(c.user, "Student updated", "student", `${b.name} (${s.studentCode})`);
  return { id };
});

export const DELETE = route(["institution_admin"], async (c) => {
  const id = idParam(c);
  const s = await requireStudent(c.user, id);
  if (!s) throw new ApiError(404, "Student not found");
  await db.delete(users).where(eq(users.id, s.userId)); // cascades to the student profile
  await logActivity(c.user, "Student removed", "student", s.studentCode);
  return { deleted: true };
});
