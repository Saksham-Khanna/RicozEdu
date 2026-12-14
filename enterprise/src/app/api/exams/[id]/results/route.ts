import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { enrolments, examinations, results } from "@/db/schema";
import { loadExam } from "@/lib/server/guards";
import { ApiError, idParam, inst, parseBody, route } from "@/lib/server/http";
import { logActivity, reqId } from "@/lib/server/services";
import { gradeFor } from "@/lib/shared";
import { sql } from "drizzle-orm";

/** Marks entry – grades are always calculated on the server. */
export const POST = route(["institution_admin", "teacher"], async (c) => {
  const instId = inst(c);
  const id = idParam(c);
  const { exam } = await loadExam(c.user, id, "write");
  const b = await parseBody(
    c.req,
    z.object({
      entries: z
        .array(z.object({ studentId: reqId, marks: z.coerce.number().min(0, "Marks cannot be negative"), remarks: z.string().max(300).nullish() }))
        .min(1, "No marks supplied"),
    }),
  );
  const enrolled = new Set(
    (await db.select({ id: enrolments.studentId }).from(enrolments).where(eq(enrolments.courseId, exam.courseId))).map((e) => e.id),
  );
  for (const e of b.entries) {
    if (e.marks > exam.totalMarks) throw new ApiError(422, `Marks cannot exceed the total of ${exam.totalMarks}`);
  }
  const entries = b.entries.filter((e) => enrolled.has(e.studentId));
  if (!entries.length) throw new ApiError(422, "No enrolled students in submission");
  await db
    .insert(results)
    .values(
      entries.map((e) => ({
        institutionId: instId,
        examId: id,
        studentId: e.studentId,
        marks: String(e.marks),
        grade: gradeFor(e.marks, exam.totalMarks),
        remarks: e.remarks || null,
      })),
    )
    .onConflictDoUpdate({
      target: [results.examId, results.studentId],
      set: { marks: sql`excluded.marks`, grade: sql`excluded.grade`, remarks: sql`excluded.remarks` },
    });
  if (exam.status === "scheduled") {
    await db.update(examinations).set({ status: "graded" }).where(and(eq(examinations.id, id)));
  }
  await logActivity(c.user, "Marks entered", "exam", `${exam.title} · ${entries.length} students`);
  return { saved: entries.length };
});
