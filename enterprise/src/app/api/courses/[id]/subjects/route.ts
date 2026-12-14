import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { subjects } from "@/db/schema";
import { idParam, inst, ok, parseBody, route } from "@/lib/server/http";
import { requireCourse } from "@/lib/server/scope";
import { logActivity, optStr } from "@/lib/server/services";

export const POST = route(["institution_admin", "teacher"], async (c) => {
  const instId = inst(c);
  const courseId = idParam(c);
  const course = await requireCourse(c.user, courseId, "write");
  const b = await parseBody(
    c.req,
    z.object({
      name: z.string().trim().min(2, "Name is required").max(150),
      code: optStr,
      description: optStr,
      hours: z.coerce.number().int().min(0).max(500).default(10),
      orderNo: z.coerce.number().int().min(1).max(500).optional(),
    }),
  );
  const existing = await db.select({ id: subjects.id }).from(subjects).where(eq(subjects.courseId, courseId));
  const [row] = await db
    .insert(subjects)
    .values({ ...b, orderNo: b.orderNo ?? existing.length + 1, institutionId: instId, courseId })
    .returning();
  await logActivity(c.user, "Subject added", "course", `${b.name} → ${course.code}`);
  return ok(row, undefined, 201);
});
