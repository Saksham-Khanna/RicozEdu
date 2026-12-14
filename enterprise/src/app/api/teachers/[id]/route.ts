import { and, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { courses, departments, teachers, users } from "@/db/schema";
import { ApiError, idParam, inst, parseBody, route } from "@/lib/server/http";
import { assertDepartment, teacherBody } from "@/lib/server/people";
import { logActivity } from "@/lib/server/services";

export const dynamic = "force-dynamic";

async function load(instId: number, id: number) {
  const [t] = await db
    .select({
      id: teachers.id,
      userId: teachers.userId,
      employeeCode: teachers.employeeCode,
      name: users.name,
      email: users.email,
      phone: users.phone,
      departmentId: teachers.departmentId,
      department: departments.name,
      qualification: teachers.qualification,
      specialization: teachers.specialization,
      experienceYears: teachers.experienceYears,
      employmentStatus: teachers.employmentStatus,
      joinDate: teachers.joinDate,
    })
    .from(teachers)
    .innerJoin(users, eq(users.id, teachers.userId))
    .leftJoin(departments, eq(departments.id, teachers.departmentId))
    .where(and(eq(teachers.id, id), eq(teachers.institutionId, instId)));
  if (!t) throw new ApiError(404, "Teacher not found");
  return t;
}

export const GET = route(["institution_admin", "teacher"], async (c) => {
  const instId = inst(c);
  const t = await load(instId, idParam(c));
  const assigned = await db
    .select({
      id: courses.id,
      code: courses.code,
      name: courses.name,
      status: courses.status,
      students: sql<number>`(select count(*)::int from enrolments e where e.course_id = ${courses.id} and e.status = 'enrolled')`,
    })
    .from(courses)
    .where(eq(courses.teacherId, t.id));
  return { ...t, courses: assigned };
});

export const PUT = route(["institution_admin"], async (c) => {
  const instId = inst(c);
  const id = idParam(c);
  const t = await load(instId, id);
  const b = await parseBody(c.req, teacherBody.omit({ password: true }));
  await assertDepartment(instId, b.departmentId);
  await db.update(users).set({ name: b.name, phone: b.phone, email: b.email, updatedAt: new Date() }).where(eq(users.id, t.userId));
  await db
    .update(teachers)
    .set({
      departmentId: b.departmentId,
      qualification: b.qualification,
      specialization: b.specialization,
      experienceYears: b.experienceYears,
      employmentStatus: b.employmentStatus,
      joinDate: b.joinDate,
    })
    .where(eq(teachers.id, id));
  await logActivity(c.user, "Teacher updated", "teacher", `${b.name} (${t.employeeCode})`);
  return { id };
});

export const DELETE = route(["institution_admin"], async (c) => {
  const instId = inst(c);
  const t = await load(instId, idParam(c));
  await db.delete(users).where(eq(users.id, t.userId));
  await logActivity(c.user, "Teacher removed", "teacher", t.employeeCode);
  return { deleted: true };
});
