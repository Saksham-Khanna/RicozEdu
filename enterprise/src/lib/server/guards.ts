import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { academicSessions, teachers } from "@/db/schema";
import { ApiError } from "./http";

export async function assertTeacher(institutionId: number, id: number | null | undefined) {
  if (!id) return;
  const [t] = await db
    .select({ id: teachers.id })
    .from(teachers)
    .where(and(eq(teachers.id, id), eq(teachers.institutionId, institutionId)));
  if (!t) throw new ApiError(422, "Selected teacher does not belong to this institution", { teacherId: "Invalid teacher" });
}

export async function assertSession(institutionId: number, id: number | null | undefined) {
  if (!id) return;
  const [t] = await db
    .select({ id: academicSessions.id })
    .from(academicSessions)
    .where(and(eq(academicSessions.id, id), eq(academicSessions.institutionId, institutionId)));
  if (!t) throw new ApiError(422, "Selected session does not belong to this institution", { sessionId: "Invalid session" });
}

import { assignments, examinations } from "@/db/schema";
import type { SessionUser } from "@/lib/shared";
import { requireCourse } from "./scope";

export async function loadExam(user: SessionUser, id: number, mode: "read" | "write") {
  const [e] = await db
    .select()
    .from(examinations)
    .where(and(eq(examinations.id, id), eq(examinations.institutionId, user.institutionId!)));
  if (!e) throw new ApiError(404, "Examination not found");
  const course = await requireCourse(user, e.courseId, mode);
  return { exam: e, course };
}

export async function loadAssignment(user: SessionUser, id: number, mode: "read" | "write") {
  const [a] = await db
    .select()
    .from(assignments)
    .where(and(eq(assignments.id, id), eq(assignments.institutionId, user.institutionId!)));
  if (!a) throw new ApiError(404, "Assignment not found");
  const course = await requireCourse(user, a.courseId, mode);
  return { assignment: a, course };
}
