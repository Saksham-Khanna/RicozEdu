import { and, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { enrolments, students } from "@/db/schema";
import { ApiError, idParam, inst, ok, parseBody, route } from "@/lib/server/http";
import { requireCourse } from "@/lib/server/scope";
import { logActivity, notifyUsers, reqId } from "@/lib/server/services";

/** Enrol one or many students into a course (institution admin only). */
export const POST = route(["institution_admin"], async (c) => {
  const instId = inst(c);
  const courseId = idParam(c);
  const course = await requireCourse(c.user, courseId, "write");
  const { studentIds } = await parseBody(c.req, z.object({ studentIds: z.array(reqId).min(1, "Select at least one student").max(500) }));
  const valid = await db
    .select({ id: students.id, userId: students.userId })
    .from(students)
    .where(and(eq(students.institutionId, instId), inArray(students.id, studentIds)));
  if (!valid.length) throw new ApiError(422, "No valid students selected");
  const current = await db.select({ id: enrolments.id }).from(enrolments).where(and(eq(enrolments.courseId, courseId), eq(enrolments.status, "enrolled")));
  if (current.length + valid.length > course.capacity) {
    throw new ApiError(422, `This course is limited to ${course.capacity} students`);
  }
  await db
    .insert(enrolments)
    .values(valid.map((s) => ({ institutionId: instId, studentId: s.id, courseId, status: "enrolled" })))
    .onConflictDoUpdate({ target: [enrolments.studentId, enrolments.courseId], set: { status: "enrolled" } });
  await notifyUsers(instId, valid.map((s) => s.userId), {
    type: "system",
    title: "Course enrolment",
    message: `You have been enrolled in ${course.code} — ${course.name}.`,
    link: `/courses/${courseId}`,
  });
  await logActivity(c.user, "Students enrolled", "course", `${valid.length} → ${course.code}`);
  return ok({ enrolled: valid.length }, undefined, 201);
});

export const DELETE = route(["institution_admin"], async (c) => {
  const courseId = idParam(c);
  await requireCourse(c.user, courseId, "write");
  const studentId = Number(c.query.get("studentId"));
  if (!studentId) throw new ApiError(400, "studentId is required");
  await db.delete(enrolments).where(and(eq(enrolments.courseId, courseId), eq(enrolments.studentId, studentId)));
  return { removed: true };
});
