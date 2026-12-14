import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { courses, submissions, teachers } from "@/db/schema";
import { loadAssignment } from "@/lib/server/guards";
import { ApiError, idParam, inst, ok, parseBody, route } from "@/lib/server/http";
import { studentOf } from "@/lib/server/scope";
import { logActivity, notifyUsers, optStr } from "@/lib/server/services";
import { todayISO } from "@/lib/shared";

/** Student submits (or re-submits) work for an assignment. */
export const POST = route(["student"], async (c) => {
  const instId = inst(c);
  const id = idParam(c);
  const { assignment, course } = await loadAssignment(c.user, id, "read");
  const me = await studentOf(c.user);
  if (!me) throw new ApiError(403, "Student profile not found");
  const b = await parseBody(
    c.req,
    z.object({
      content: optStr,
      fileUrl: z.string().trim().url("Enter a valid URL").nullish().or(z.literal("")).transform((v) => v || null),
    }),
  );
  if (!b.content && !b.fileUrl) throw new ApiError(422, "Add a written answer or a link to your work");
  const late = todayISO() > assignment.dueDate;
  const [prev] = await db.select().from(submissions).where(and(eq(submissions.assignmentId, id), eq(submissions.studentId, me.id)));
  if (prev?.status === "graded") throw new ApiError(409, "This submission has already been graded");
  const [row] = await db
    .insert(submissions)
    .values({ institutionId: instId, assignmentId: id, studentId: me.id, content: b.content, fileUrl: b.fileUrl, status: late ? "late" : "submitted" })
    .onConflictDoUpdate({
      target: [submissions.assignmentId, submissions.studentId],
      set: { content: b.content, fileUrl: b.fileUrl, status: late ? "late" : "submitted", submittedAt: new Date() },
    })
    .returning();
  if (course.teacherId) {
    const [t] = await db.select({ userId: teachers.userId }).from(teachers).where(eq(teachers.id, course.teacherId));
    if (t) {
      await notifyUsers(instId, [t.userId], {
        type: "assignment",
        title: "New submission",
        message: `${c.user.name} submitted ${assignment.title}${late ? " (late)" : ""}.`,
        link: `/assignments/${id}`,
      });
    }
  }
  await logActivity(c.user, "Assignment submitted", "assignment", assignment.title);
  void courses;
  return ok(row, undefined, 201);
});
