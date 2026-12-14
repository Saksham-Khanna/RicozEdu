import { and, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { courses, enrolments, parentStudents, students, teachers } from "@/db/schema";
import type { SessionUser } from "@/lib/shared";
import { ApiError } from "./http";

export async function teacherOf(user: SessionUser) {
  const [t] = await db.select().from(teachers).where(eq(teachers.userId, user.id)).limit(1);
  return t ?? null;
}

export async function studentOf(user: SessionUser) {
  const [s] = await db.select().from(students).where(eq(students.userId, user.id)).limit(1);
  return s ?? null;
}

export async function linkedStudentIds(user: SessionUser): Promise<number[]> {
  const rows = await db
    .select({ id: parentStudents.studentId })
    .from(parentStudents)
    .where(eq(parentStudents.parentUserId, user.id));
  return rows.map((r) => r.id);
}

/** Student ids the user may see. `null` means every student of the institution. */
export async function studentScope(user: SessionUser): Promise<number[] | null> {
  if (user.role === "institution_admin" || user.role === "super_admin") return null;
  if (user.role === "student") {
    const s = await studentOf(user);
    return s ? [s.id] : [];
  }
  if (user.role === "parent") return linkedStudentIds(user);
  // teacher: students enrolled in their courses
  const t = await teacherOf(user);
  if (!t) return [];
  const rows = await db
    .selectDistinct({ id: enrolments.studentId })
    .from(enrolments)
    .innerJoin(courses, eq(courses.id, enrolments.courseId))
    .where(and(eq(courses.teacherId, t.id), eq(enrolments.institutionId, user.institutionId!)));
  return rows.map((r) => r.id);
}

/** Course ids the user may see. `null` means every course of the institution. */
export async function courseScope(user: SessionUser): Promise<number[] | null> {
  if (user.role === "institution_admin" || user.role === "super_admin") return null;
  if (user.role === "teacher") {
    const t = await teacherOf(user);
    if (!t) return [];
    const rows = await db.select({ id: courses.id }).from(courses).where(eq(courses.teacherId, t.id));
    return rows.map((r) => r.id);
  }
  const sids = await studentScope(user);
  if (!sids || sids.length === 0) return [];
  const rows = await db
    .selectDistinct({ id: enrolments.courseId })
    .from(enrolments)
    .where(and(inArray(enrolments.studentId, sids), eq(enrolments.status, "enrolled")));
  return rows.map((r) => r.id);
}

/** Loads a course inside the user's institution and checks read/write permission. */
export async function requireCourse(user: SessionUser, courseId: number, mode: "read" | "write" = "read") {
  const [course] = await db
    .select()
    .from(courses)
    .where(and(eq(courses.id, courseId), eq(courses.institutionId, user.institutionId!)))
    .limit(1);
  if (!course) throw new ApiError(404, "Course not found");
  if (user.role === "institution_admin") return course;
  if (user.role === "teacher") {
    const t = await teacherOf(user);
    if (!t || course.teacherId !== t.id) throw new ApiError(403, "This course is not assigned to you");
    return course;
  }
  if (mode === "write") throw new ApiError(403, "You do not have permission to modify this course");
  const ids = await courseScope(user);
  if (!ids || !ids.includes(courseId)) throw new ApiError(403, "You are not enrolled in this course");
  return course;
}

/** Ensures the student belongs to the institution and the caller may access them. */
export async function requireStudent(user: SessionUser, studentId: number) {
  const [s] = await db
    .select()
    .from(students)
    .where(and(eq(students.id, studentId), eq(students.institutionId, user.institutionId!)))
    .limit(1);
  if (!s) throw new ApiError(404, "Student not found");
  const scope = await studentScope(user);
  if (scope && !scope.includes(studentId)) throw new ApiError(403, "You do not have access to this student");
  return s;
}
