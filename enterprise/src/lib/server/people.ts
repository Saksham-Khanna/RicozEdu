import { and, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { departments, enrolments, parentStudents, students, teachers, users, courses } from "@/db/schema";
import { createUserAccount, nextEmployeeCode, nextStudentCodes } from "./accounts";
import { ApiError } from "./http";
import { email, name, optDate, optId, optStr, reqId } from "./services";

const looseEmail = z.string().trim().toLowerCase().email("Enter a valid email").nullish().or(z.literal("")).transform((v) => v || null);
const looseEmailStr = z.union([z.literal(""), z.string().trim().toLowerCase().email("Enter a valid email")]);

export const studentBody = z.object({
  name,
  email,
  phone: optStr,
  password: z.string().min(8, "Password must be at least 8 characters").optional().or(z.literal("")),
  departmentId: optId,
  dateOfBirth: optDate,
  gender: optStr,
  address: optStr,
  guardianName: optStr,
  guardianPhone: optStr,
  guardianEmail: looseEmail,
  admissionDate: optDate,
  status: z.enum(["active", "inactive", "graduated", "suspended"]).default("active"),
  courseIds: z.array(reqId).optional(),
  createParentAccount: z.boolean().optional(),
});
export type StudentInput = z.infer<typeof studentBody>;

export const teacherBody = z.object({
  name,
  email,
  phone: optStr,
  password: z.string().min(8, "Password must be at least 8 characters").optional().or(z.literal("")),
  departmentId: optId,
  qualification: optStr,
  specialization: optStr,
  experienceYears: z.coerce.number().int().min(0).max(70).default(0),
  employmentStatus: z.enum(["active", "on_leave", "resigned"]).default("active"),
  joinDate: optDate,
});
export type TeacherInput = z.infer<typeof teacherBody>;
export { looseEmailStr };

export async function assertDepartment(institutionId: number, id: number | null | undefined) {
  if (!id) return;
  const [d] = await db
    .select({ id: departments.id })
    .from(departments)
    .where(and(eq(departments.id, id), eq(departments.institutionId, institutionId)));
  if (!d) throw new ApiError(422, "Selected department does not belong to this institution", { departmentId: "Invalid department" });
}

export async function createStudent(institutionId: number, d: StudentInput, presetCode?: string) {
  await assertDepartment(institutionId, d.departmentId);
  const code = presetCode ?? (await nextStudentCodes(institutionId, 1))[0];
  const acc = await createUserAccount({
    institutionId,
    email: d.email,
    name: d.name,
    role: "student",
    phone: d.phone,
    password: d.password || null,
  });
  const [s] = await db
    .insert(students)
    .values({
      institutionId,
      userId: acc.user.id,
      studentCode: code,
      departmentId: d.departmentId,
      dateOfBirth: d.dateOfBirth,
      gender: d.gender,
      address: d.address,
      guardianName: d.guardianName,
      guardianPhone: d.guardianPhone,
      guardianEmail: d.guardianEmail,
      admissionDate: d.admissionDate ?? new Date().toISOString().slice(0, 10),
      status: d.status,
    })
    .returning();
  if (d.courseIds?.length) {
    const valid = await db
      .select({ id: courses.id })
      .from(courses)
      .where(and(eq(courses.institutionId, institutionId), inArray(courses.id, d.courseIds)));
    if (valid.length) {
      await db
        .insert(enrolments)
        .values(valid.map((c) => ({ institutionId, studentId: s.id, courseId: c.id })))
        .onConflictDoNothing();
    }
  }
  let parent: { email: string; password: string | null } | null = null;
  if (d.createParentAccount && d.guardianEmail) {
    const [existing] = await db.select().from(users).where(eq(users.email, d.guardianEmail));
    let parentUserId: number | null = null;
    if (existing) {
      if (existing.role === "parent" && existing.institutionId === institutionId) {
        parentUserId = existing.id;
        parent = { email: existing.email, password: null };
      }
    } else {
      const p = await createUserAccount({
        institutionId,
        email: d.guardianEmail,
        name: d.guardianName || `Guardian of ${d.name}`,
        role: "parent",
        phone: d.guardianPhone,
      });
      parentUserId = p.user.id;
      parent = { email: d.guardianEmail, password: p.plainPassword };
    }
    if (parentUserId) {
      await db
        .insert(parentStudents)
        .values({ institutionId, parentUserId, studentId: s.id, relationship: "guardian" })
        .onConflictDoNothing();
    }
  }
  return {
    student: s,
    credentials: { email: d.email, password: acc.plainPassword, studentCode: code },
    parent,
  };
}

export async function createTeacher(institutionId: number, d: TeacherInput) {
  await assertDepartment(institutionId, d.departmentId);
  const acc = await createUserAccount({
    institutionId,
    email: d.email,
    name: d.name,
    role: "teacher",
    phone: d.phone,
    password: d.password || null,
  });
  const [t] = await db
    .insert(teachers)
    .values({
      institutionId,
      userId: acc.user.id,
      employeeCode: await nextEmployeeCode(institutionId),
      departmentId: d.departmentId,
      qualification: d.qualification,
      specialization: d.specialization,
      experienceYears: d.experienceYears,
      employmentStatus: d.employmentStatus,
      joinDate: d.joinDate ?? new Date().toISOString().slice(0, 10),
    })
    .returning();
  return { teacher: t, credentials: { email: d.email, password: acc.plainPassword, employeeCode: t.employeeCode } };
}
