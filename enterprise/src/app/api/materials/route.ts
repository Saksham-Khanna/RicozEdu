import { and, desc, eq, inArray, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { courses, materials } from "@/db/schema";
import { inst, ok, pageMeta, paging, parseBody, route } from "@/lib/server/http";
import { courseScope, requireCourse } from "@/lib/server/scope";
import { logActivity, notifyCourseAudience, optStr, reqId } from "@/lib/server/services";

export const dynamic = "force-dynamic";

export const GET = route("any", async (c) => {
  const instId = inst(c);
  const { page, limit, offset } = paging(c.query, 12);
  const courseId = Number(c.query.get("courseId")) || null;
  const scope = await courseScope(c.user);
  const where = and(
    eq(materials.institutionId, instId),
    scope ? inArray(materials.courseId, scope) : undefined,
    courseId ? eq(materials.courseId, courseId) : undefined,
  );
  const [{ total }] = await db.select({ total: sql<number>`count(*)::int` }).from(materials).where(where);
  const rows = await db
    .select({
      id: materials.id,
      title: materials.title,
      kind: materials.kind,
      url: materials.url,
      description: materials.description,
      createdAt: materials.createdAt,
      courseId: courses.id,
      course: courses.name,
      courseCode: courses.code,
    })
    .from(materials)
    .innerJoin(courses, eq(courses.id, materials.courseId))
    .where(where)
    .orderBy(desc(materials.createdAt))
    .limit(limit)
    .offset(offset);
  return ok(rows, pageMeta(total, page, limit));
});

export const POST = route(["institution_admin", "teacher"], async (c) => {
  const instId = inst(c);
  const b = await parseBody(
    c.req,
    z.object({
      courseId: reqId,
      title: z.string().trim().min(2, "Title is required").max(150),
      kind: z.enum(["document", "video", "link", "reading"]).default("document"),
      url: z.string().trim().url("Enter a valid URL"),
      description: optStr,
    }),
  );
  const course = await requireCourse(c.user, b.courseId, "write");
  const [row] = await db.insert(materials).values({ ...b, institutionId: instId, uploadedBy: c.user.id }).returning();
  await notifyCourseAudience(
    instId,
    course.id,
    { type: "system", title: "New learning material", message: `${b.title} was added to ${course.code}.`, link: "/materials" },
    false,
  );
  await logActivity(c.user, "Material added", "material", `${b.title} (${course.code})`);
  return ok(row, undefined, 201);
});
