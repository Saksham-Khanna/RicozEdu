import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { subjects } from "@/db/schema";
import { ApiError, idParam, inst, parseBody, route } from "@/lib/server/http";
import { requireCourse } from "@/lib/server/scope";
import { optStr } from "@/lib/server/services";

async function load(instId: number, id: number) {
  const [s] = await db.select().from(subjects).where(and(eq(subjects.id, id), eq(subjects.institutionId, instId)));
  if (!s) throw new ApiError(404, "Subject not found");
  return s;
}

export const PUT = route(["institution_admin", "teacher"], async (c) => {
  const instId = inst(c);
  const s = await load(instId, idParam(c));
  await requireCourse(c.user, s.courseId, "write");
  const b = await parseBody(
    c.req,
    z.object({
      name: z.string().trim().min(2, "Name is required").max(150).optional(),
      code: optStr.optional(),
      description: optStr.optional(),
      hours: z.coerce.number().int().min(0).max(500).optional(),
      orderNo: z.coerce.number().int().min(1).max(500).optional(),
      progress: z.enum(["pending", "in_progress", "completed"]).optional(),
    }),
  );
  const patch = Object.fromEntries(Object.entries(b).filter(([, v]) => v !== undefined));
  const [row] = await db.update(subjects).set(patch).where(eq(subjects.id, s.id)).returning();
  return row;
});

export const DELETE = route(["institution_admin", "teacher"], async (c) => {
  const instId = inst(c);
  const s = await load(instId, idParam(c));
  await requireCourse(c.user, s.courseId, "write");
  await db.delete(subjects).where(eq(subjects.id, s.id));
  return { deleted: true };
});
