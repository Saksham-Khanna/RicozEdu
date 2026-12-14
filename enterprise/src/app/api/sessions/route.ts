import { desc, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { academicSessions } from "@/db/schema";
import { inst, ok, parseBody, route } from "@/lib/server/http";
import { logActivity, reqDate } from "@/lib/server/services";

export const dynamic = "force-dynamic";

const sessionSchema = z
  .object({
    name: z.string().trim().min(2, "Name is required").max(60),
    startDate: reqDate,
    endDate: reqDate,
    isCurrent: z.boolean().default(false),
  })
  .refine((v) => v.endDate > v.startDate, { message: "End date must be after start date", path: ["endDate"] });

export const GET = route(["institution_admin", "teacher"], async (c) =>
  db
    .select()
    .from(academicSessions)
    .where(eq(academicSessions.institutionId, inst(c)))
    .orderBy(desc(academicSessions.startDate)),
);

export const POST = route(["institution_admin"], async (c) => {
  const instId = inst(c);
  const b = await parseBody(c.req, sessionSchema);
  if (b.isCurrent) await db.update(academicSessions).set({ isCurrent: false }).where(eq(academicSessions.institutionId, instId));
  const [row] = await db.insert(academicSessions).values({ ...b, institutionId: instId }).returning();
  await logActivity(c.user, "Academic session created", "session", b.name);
  return ok(row, undefined, 201);
});

