import bcrypt from "bcryptjs";
import crypto from "crypto";
import { and, eq, like } from "drizzle-orm";
import { db } from "@/db";
import { institutions, students, teachers, users } from "@/db/schema";
import { ApiError } from "./http";

export const hashPassword = (p: string) => bcrypt.hash(p, 10);

export function tempPassword() {
  return crypto.randomBytes(6).toString("base64url") + "9!";
}

export async function createUserAccount(input: {
  institutionId: number | null;
  email: string;
  name: string;
  role: string;
  phone?: string | null;
  password?: string | null;
}) {
  const existing = await db.select({ id: users.id }).from(users).where(eq(users.email, input.email)).limit(1);
  if (existing.length) throw new ApiError(409, `The email ${input.email} is already registered`);
  const plain = input.password || tempPassword();
  const [u] = await db
    .insert(users)
    .values({
      institutionId: input.institutionId,
      email: input.email,
      name: input.name,
      role: input.role,
      phone: input.phone ?? null,
      passwordHash: await hashPassword(plain),
    })
    .returning();
  return { user: u, plainPassword: plain, generated: !input.password };
}

export async function getInstitution(id: number) {
  const [i] = await db.select().from(institutions).where(eq(institutions.id, id)).limit(1);
  if (!i) throw new ApiError(404, "Institution not found");
  return i;
}

/** Generates `n` unique student ids such as NBU-26-0007 */
export async function nextStudentCodes(institutionId: number, n = 1) {
  const inst = await getInstitution(institutionId);
  const yy = String(new Date().getFullYear()).slice(2);
  const prefix = `${inst.code}-${yy}-`;
  const rows = await db
    .select({ code: students.studentCode })
    .from(students)
    .where(and(eq(students.institutionId, institutionId), like(students.studentCode, `${prefix}%`)));
  let max = 0;
  for (const r of rows) max = Math.max(max, Number(r.code.slice(prefix.length)) || 0);
  return Array.from({ length: n }, (_, i) => `${prefix}${String(max + i + 1).padStart(4, "0")}`);
}

export async function nextEmployeeCode(institutionId: number) {
  const inst = await getInstitution(institutionId);
  const rows = await db
    .select({ code: teachers.employeeCode })
    .from(teachers)
    .where(eq(teachers.institutionId, institutionId));
  const prefix = `${inst.code}-T-`;
  let max = 0;
  for (const r of rows) if (r.code.startsWith(prefix)) max = Math.max(max, Number(r.code.slice(prefix.length)) || 0);
  return `${prefix}${String(max + 1).padStart(3, "0")}`;
}

export function institutionCodeFrom(name: string) {
  const letters = name
    .split(/\s+/)
    .map((w) => w[0])
    .join("")
    .replace(/[^a-zA-Z]/g, "")
    .toUpperCase()
    .slice(0, 4);
  return (letters.length >= 2 ? letters : name.replace(/[^a-zA-Z]/g, "").toUpperCase().slice(0, 3) || "INS") +
    crypto.randomInt(10, 99);
}
