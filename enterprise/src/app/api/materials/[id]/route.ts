import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { materials } from "@/db/schema";
import { ApiError, idParam, inst, route } from "@/lib/server/http";
import { requireCourse } from "@/lib/server/scope";

export const DELETE = route(["institution_admin", "teacher"], async (c) => {
  const instId = inst(c);
  const [m] = await db.select().from(materials).where(and(eq(materials.id, idParam(c)), eq(materials.institutionId, instId)));
  if (!m) throw new ApiError(404, "Material not found");
  await requireCourse(c.user, m.courseId, "write");
  await db.delete(materials).where(eq(materials.id, m.id));
  return { deleted: true };
});
