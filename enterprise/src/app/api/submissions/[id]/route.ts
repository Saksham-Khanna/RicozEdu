import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { assignments, students, submissions } from "@/db/schema";
import { loadAssignment } from "@/lib/server/guards";
import { ApiError, idParam, inst, parseBody, route } from "@/lib/server/http";
import { logActivity, notifyUsers, optStr } from "@/lib/server/services";

/** Teacher grades a submission and leaves feedback. */
export const PUT = route(["institution_admin", "teacher"], async (c) => {
  const instId = inst(c);
  const id = idParam(c);
  const [sub] = await db.select().from(submissions).where(and(eq(submissions.id, id), eq(submissions.institutionId, instId)));
  if (!sub) throw new ApiError(404, "Submission not found");
  const { assignment } = await loadAssignment(c.user, sub.assignmentId, "write");
  const b = await parseBody(c.req, z.object({ marks: z.coerce.number().min(0), feedback: optStr }));
  if (b.marks > assignment.maxMarks) throw new ApiError(422, `Marks cannot exceed ${assignment.maxMarks}`, { marks: `Max ${assignment.maxMarks}` });
  const [row] = await db
    .update(submissions)
    .set({ marks: String(b.marks), feedback: b.feedback, status: "graded", gradedAt: new Date() })
    .where(eq(submissions.id, id))
    .returning();
  const [st] = await db.select({ userId: students.userId }).from(students).where(eq(students.id, sub.studentId));
  if (st) {
    await notifyUsers(instId, [st.userId], {
      type: "assignment",
      title: "Assignment graded",
      message: `${assignment.title}: ${b.marks}/${assignment.maxMarks}${b.feedback ? " — feedback available" : ""}.`,
      link: `/assignments/${assignment.id}`,
    });
  }
  await logActivity(c.user, "Submission graded", "assignment", assignment.title);
  void assignments;
  return row;
});
