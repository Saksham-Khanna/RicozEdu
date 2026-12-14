import { and, desc, eq, inArray, isNull, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { institutions, notifications, users } from "@/db/schema";
import { ApiError, ok, pageMeta, paging, parseBody, route } from "@/lib/server/http";
import { logActivity, notifyCourseAudience, notifyUsers, reqId } from "@/lib/server/services";
import { requireCourse } from "@/lib/server/scope";

export const dynamic = "force-dynamic";

export const GET = route("any", async (c) => {
  const { page, limit, offset } = paging(c.query, 15);
  const unreadOnly = c.query.get("unread") === "1";
  const type = c.query.get("type");
  const where = and(
    eq(notifications.userId, c.user.id),
    unreadOnly ? isNull(notifications.readAt) : undefined,
    type ? eq(notifications.type, type) : undefined,
  );
  const [{ total }] = await db.select({ total: sql<number>`count(*)::int` }).from(notifications).where(where);
  const [{ unread }] = await db
    .select({ unread: sql<number>`count(*)::int` })
    .from(notifications)
    .where(and(eq(notifications.userId, c.user.id), isNull(notifications.readAt)));
  const rows = await db
    .select()
    .from(notifications)
    .where(where)
    .orderBy(desc(notifications.createdAt))
    .limit(limit)
    .offset(offset);
  return ok(rows, { ...pageMeta(total, page, limit), unread });
});

/** Mark notifications as read. */
export const PATCH = route("any", async (c) => {
  const b = await parseBody(c.req, z.object({ ids: z.array(reqId).optional(), all: z.boolean().optional() }));
  const base = and(eq(notifications.userId, c.user.id), isNull(notifications.readAt));
  if (b.all) await db.update(notifications).set({ readAt: new Date() }).where(base);
  else if (b.ids?.length) await db.update(notifications).set({ readAt: new Date() }).where(and(base, inArray(notifications.id, b.ids)));
  return { updated: true };
});

/** Publish an announcement. Admins reach any audience, teachers their course, super admins institution admins. */
export const POST = route(["super_admin", "institution_admin", "teacher"], async (c) => {
  const b = await parseBody(
    c.req,
    z.object({
      title: z.string().trim().min(3, "Title is required").max(150),
      message: z.string().trim().min(3, "Message is required").max(1000),
      audience: z.enum(["all", "students", "teachers", "parents", "course", "institution_admins"]),
      courseId: z.preprocess((v) => (v ? Number(v) : undefined), z.number().int().positive().optional()),
      institutionId: z.preprocess((v) => (v ? Number(v) : undefined), z.number().int().positive().optional()),
    }),
  );
  const type = "announcement";
  if (c.user.role === "super_admin") {
    if (b.audience !== "institution_admins") throw new ApiError(422, "Platform announcements go to institution administrators");
    const admins = await db
      .select({ id: users.id, institutionId: users.institutionId })
      .from(users)
      .innerJoin(institutions, eq(institutions.id, users.institutionId))
      .where(and(eq(users.role, "institution_admin"), b.institutionId ? eq(users.institutionId, b.institutionId) : undefined));
    for (const a of admins) await notifyUsers(a.institutionId, [a.id], { type, title: b.title, message: b.message });
    await logActivity(c.user, "Platform announcement", "notification", b.title);
    return { sent: admins.length };
  }
  const instId = c.user.institutionId!;
  if (c.user.role === "teacher" && b.audience !== "course") throw new ApiError(403, "Teachers can only announce to their own courses");
  if (b.audience === "course") {
    if (!b.courseId) throw new ApiError(422, "Select a course", { courseId: "Select a course" });
    await requireCourse(c.user, b.courseId, "write");
    await notifyCourseAudience(instId, b.courseId, { type, title: b.title, message: b.message });
  } else {
    const roles = { all: ["student", "teacher", "parent", "institution_admin"], students: ["student"], teachers: ["teacher"], parents: ["parent"], institution_admins: [] }[b.audience];
    const rows = await db
      .select({ id: users.id })
      .from(users)
      .where(and(eq(users.institutionId, instId), inArray(users.role, roles), eq(users.status, "active")));
    await notifyUsers(instId, rows.map((r) => r.id), { type, title: b.title, message: b.message });
  }
  await logActivity(c.user, "Announcement published", "notification", b.title);
  return { sent: true };
});
