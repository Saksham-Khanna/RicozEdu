import { and, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { activityLogs, enrolments, notifications, parentStudents, students, users } from "@/db/schema";
import type { SessionUser } from "@/lib/shared";
import { z } from "zod";

export async function logActivity(
  user: Pick<SessionUser, "id" | "institutionId"> | null,
  action: string,
  entity?: string,
  details?: string,
  institutionId?: number | null,
) {
  try {
    await db.insert(activityLogs).values({
      institutionId: institutionId ?? user?.institutionId ?? null,
      userId: user?.id ?? null,
      action,
      entity: entity ?? null,
      details: details ?? null,
    });
  } catch (e) {
    console.error("activity log failed", e);
  }
}

type Note = { type: string; title: string; message: string; link?: string };

export async function notifyUsers(institutionId: number | null, userIds: number[], note: Note) {
  const ids = [...new Set(userIds)];
  if (!ids.length) return;
  await db.insert(notifications).values(
    ids.map((userId) => ({
      institutionId,
      userId,
      type: note.type,
      title: note.title,
      message: note.message,
      link: note.link ?? null,
    })),
  );
}

export async function notifyRoles(institutionId: number, roles: string[], note: Note) {
  const rows = await db
    .select({ id: users.id })
    .from(users)
    .where(and(eq(users.institutionId, institutionId), inArray(users.role, roles), eq(users.status, "active")));
  await notifyUsers(institutionId, rows.map((r) => r.id), note);
}

/** Notifies the students enrolled in a course and their linked parents. */
export async function notifyCourseAudience(institutionId: number, courseId: number, note: Note, includeParents = true) {
  const rows = await db
    .select({ userId: students.userId, studentId: students.id })
    .from(enrolments)
    .innerJoin(students, eq(students.id, enrolments.studentId))
    .where(and(eq(enrolments.courseId, courseId), eq(enrolments.status, "enrolled")));
  const ids = rows.map((r) => r.userId);
  if (includeParents && rows.length) {
    const parents = await db
      .select({ id: parentStudents.parentUserId })
      .from(parentStudents)
      .where(inArray(parentStudents.studentId, rows.map((r) => r.studentId)));
    ids.push(...parents.map((p) => p.id));
  }
  await notifyUsers(institutionId, ids, note);
}

// ---------- zod helpers ----------
export const optStr = z
  .string()
  .trim()
  .max(2000)
  .nullish()
  .transform((v) => (v ? v : null));
export const optDate = z
  .string()
  .trim()
  .nullish()
  .refine((v) => !v || /^\d{4}-\d{2}-\d{2}$/.test(v), "Must be a valid date")
  .transform((v) => (v ? v : null));
export const reqDate = z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, "Must be a valid date");
export const optId = z.preprocess(
  (v) => (v === "" || v === null || v === undefined ? null : Number(v)),
  z.number().int().positive().nullable(),
);
export const reqId = z.coerce.number().int().positive();
export const email = z.string().trim().toLowerCase().email("Enter a valid email address");
export const password = z.string().min(8, "Password must be at least 8 characters").max(100);
export const name = z.string().trim().min(2, "Name is required").max(120);

export const institutionBase = {
  name: z.string().trim().min(3, "Name is required").max(150),
  type: z.enum(["school", "college", "university", "institute"]).default("college"),
  email: z.string().trim().toLowerCase().email("Enter a valid email").nullish().or(z.literal("")).transform((v) => v || null),
  phone: optStr,
  address: optStr,
  city: optStr,
  country: optStr,
  website: optStr,
};

