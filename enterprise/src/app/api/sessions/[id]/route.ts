import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { academicSessions } from "@/db/schema";
import { ApiError, idParam, inst, parseBody, route } from "@/lib/server/http";
import { logActivity, reqDate } from "@/lib/server/services";

const schema = z
  .object({
    name: z.string().trim().min(2, "Name is required").max(60),
    startDate: reqDate,
    endDate: reqDate,
    isCurrent: z.boolean().default(false),
  })
  .refine((v) => v.endDate > v.startDate, { message: "End date must be after start date", path: ["endDate"] });

export const PUT = route(["institution_admin"], async (c) => {
  const instId = inst(c);
  const id = idParam(c);
  const b = await parseBody(c.req, schema);
  if (b.isCurrent) await db.update(academicSessions).set({ isCurrent: false }).where(eq(academicSessions.institutionId, instId));
  const [row] = await db
    .update(academicSessions)
    .set(b)
    .where(and(eq(academicSessions.id, id), eq(academicSessions.institutionId, instId)))
    .returning();
  if (!row) throw new ApiError(404, "Session not found");
  await logActivity(c.user, "Academic session updated", "session", b.name);
  return row;
});

export const DELETE = route(["institution_admin"], async (c) => {
  const instId = inst(c);
  const [row] = await db
    .delete(academicSessions)
    .where(and(eq(academicSessions.id, idParam(c)), eq(academicSessions.institutionId, instId)))
    .returning();
  if (!row) throw new ApiError(404, "Session not found");
  await logActivity(c.user, "Academic session deleted", "session", row.name);
  return { deleted: true };
});
