import { and, asc, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { assignments, enrolments, students, submissions, users } from "@/db/schema";
import { loadAssignment } from "@/lib/server/guards";
import { idParam, route, parseBody } from "@/lib/server/http";
import { studentOf } from "@/lib/server/scope";
import { logActivity, optStr, reqDate } from "@/lib/server/services";

export const dynamic = "force-dynamic";

export const GET = route("any", async (c) => {
  const id = idParam(c);
  const { assignment, course } = await loadAssignment(c.user, id, "read");
  const staff = c.user.role === "institution_admin" || c.user.role === "teacher";
  let list: unknown[] = [];
  let mine = null;
  if (staff) {
    list = await db
      .select({
        studentId: students.id,
        studentCode: students.studentCode,
        name: users.name,
        submissionId: submissions.id,
        status: submissions.status,
        content: submissions.content,
        fileUrl: submissions.fileUrl,
        submittedAt: submissions.submittedAt,
        marks: submissions.marks,
        feedback: submissions.feedback,
      })
      .from(enrolments)
      .innerJoin(students, eq(students.id, enrolments.studentId))
      .innerJoin(users, eq(users.id, students.userId))
      .leftJoin(submissions, and(eq(submissions.studentId, students.id), eq(submissions.assignmentId, id)))
      .where(and(eq(enrolments.courseId, assignment.courseId), eq(enrolments.status, "enrolled")))
      .orderBy(asc(users.name));
  } else if (c.user.role === "student") {
    const me = await studentOf(c.user);
    if (me) {
      const [s] = await db.select().from(submissions).where(and(eq(submissions.assignmentId, id), eq(submissions.studentId, me.id)));
      mine = s ?? null;
    }
  }
  return { ...assignment, course: course.name, courseCode: course.code, roster: list, mine };
});

export const PUT = route(["institution_admin", "teacher"], async (c) => {
  const id = idParam(c);
  await loadAssignment(c.user, id, "write");
  const b = await parseBody(
    c.req,
    z.object({
      title: z.string().trim().min(2, "Title is required").max(150),
      description: optStr,
      resourceUrl: z.string().trim().url("Enter a valid URL").nullish().or(z.literal("")).transform((v) => v || null),
      dueDate: reqDate,
      maxMarks: z.coerce.number().int().min(1).max(1000),
    }),
  );
  const [row] = await db.update(assignments).set(b).where(eq(assignments.id, id)).returning();
  await logActivity(c.user, "Assignment updated", "assignment", b.title);
  return row;
});

export const DELETE = route(["institution_admin", "teacher"], async (c) => {
  const id = idParam(c);
  const { assignment } = await loadAssignment(c.user, id, "write");
  await db.delete(assignments).where(eq(assignments.id, id));
  await logActivity(c.user, "Assignment deleted", "assignment", assignment.title);
  return { deleted: true };
});
