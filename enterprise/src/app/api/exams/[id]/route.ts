import { and, asc, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { courses, enrolments, examinations, results, students, users } from "@/db/schema";
import { loadExam } from "@/lib/server/guards";
import { idParam, inst, parseBody, route } from "@/lib/server/http";
import { studentScope } from "@/lib/server/scope";
import { logActivity, optStr, reqDate } from "@/lib/server/services";

export const dynamic = "force-dynamic";

export const GET = route("any", async (c) => {
  const instId = inst(c);
  const id = idParam(c);
  const { exam, course } = await loadExam(c.user, id, "read");
  const staff = c.user.role === "institution_admin" || c.user.role === "teacher";
  const scope = await studentScope(c.user);
  // staff see the whole roster (enrolled students with their marks); students/parents only published own results
  const rows = await db
    .select({
      studentId: students.id,
      studentCode: students.studentCode,
      name: users.name,
      marks: results.marks,
      grade: results.grade,
      remarks: results.remarks,
    })
    .from(enrolments)
    .innerJoin(students, eq(students.id, enrolments.studentId))
    .innerJoin(users, eq(users.id, students.userId))
    .leftJoin(results, and(eq(results.studentId, students.id), eq(results.examId, id)))
    .where(and(eq(enrolments.courseId, exam.courseId), eq(enrolments.institutionId, instId)))
    .orderBy(asc(users.name));
  const visible = staff
    ? rows
    : exam.status === "published"
      ? rows.filter((r) => scope?.includes(r.studentId))
      : [];
  const passPct = 40;
  return { ...exam, course: course.name, courseCode: course.code, passPct, roster: visible.map((r) => ({ ...r, marks: r.marks === null ? null : Number(r.marks) })) };
});

export const PUT = route(["institution_admin", "teacher"], async (c) => {
  const id = idParam(c);
  await loadExam(c.user, id, "write");
  const b = await parseBody(
    c.req,
    z.object({
      title: z.string().trim().min(2, "Title is required").max(150),
      type: z.enum(["quiz", "midterm", "final", "practical"]),
      examDate: reqDate,
      totalMarks: z.coerce.number().int().min(1).max(1000),
      description: optStr,
    }),
  );
  const [row] = await db.update(examinations).set(b).where(eq(examinations.id, id)).returning();
  await logActivity(c.user, "Examination updated", "exam", b.title);
  return row;
});

export const DELETE = route(["institution_admin", "teacher"], async (c) => {
  const id = idParam(c);
  const { exam } = await loadExam(c.user, id, "write");
  await db.delete(examinations).where(eq(examinations.id, id));
  await logActivity(c.user, "Examination deleted", "exam", exam.title);
  void courses;
  return { deleted: true };
});
