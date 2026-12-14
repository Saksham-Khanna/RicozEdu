import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { examinations, results } from "@/db/schema";
import { loadExam } from "@/lib/server/guards";
import { ApiError, idParam, inst, parseBody, route } from "@/lib/server/http";
import { logActivity, notifyCourseAudience } from "@/lib/server/services";

export const POST = route(["institution_admin", "teacher"], async (c) => {
  const instId = inst(c);
  const id = idParam(c);
  const { exam, course } = await loadExam(c.user, id, "write");
  const { publish } = await parseBody(c.req, z.object({ publish: z.boolean() }));
  if (publish) {
    const has = await db.select({ id: results.id }).from(results).where(eq(results.examId, id)).limit(1);
    if (!has.length) throw new ApiError(422, "Enter marks before publishing results");
  }
  await db.update(examinations).set({ status: publish ? "published" : "graded" }).where(eq(examinations.id, id));
  if (publish) {
    await notifyCourseAudience(instId, course.id, {
      type: "exam",
      title: "Results published",
      message: `Results for ${exam.title} (${course.code}) are now available.`,
      link: `/exams/${id}`,
    });
  }
  await logActivity(c.user, publish ? "Results published" : "Results unpublished", "exam", exam.title);
  return { status: publish ? "published" : "graded" };
});
