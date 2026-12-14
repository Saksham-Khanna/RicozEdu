import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { departments } from "@/db/schema";
import { ApiError, idParam, inst, parseBody, route } from "@/lib/server/http";
import { logActivity, optStr } from "@/lib/server/services";

const schema = z.object({
  name: z.string().trim().min(2, "Name is required").max(120),
  code: z.string().trim().toUpperCase().min(2, "Code is required").max(12),
  headName: optStr,
  description: optStr,
});

export const PUT = route(["institution_admin"], async (c) => {
  const instId = inst(c);
  const b = await parseBody(c.req, schema);
  const [row] = await db
    .update(departments)
    .set(b)
    .where(and(eq(departments.id, idParam(c)), eq(departments.institutionId, instId)))
    .returning();
  if (!row) throw new ApiError(404, "Department not found");
  await logActivity(c.user, "Department updated", "department", b.name);
  return row;
});

export const DELETE = route(["institution_admin"], async (c) => {
  const instId = inst(c);
  const [row] = await db
    .delete(departments)
    .where(and(eq(departments.id, idParam(c)), eq(departments.institutionId, instId)))
    .returning();
  if (!row) throw new ApiError(404, "Department not found");
  await logActivity(c.user, "Department deleted", "department", row.name);
  return { deleted: true };
});
