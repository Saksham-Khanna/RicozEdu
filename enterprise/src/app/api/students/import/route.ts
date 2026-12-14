import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { departments } from "@/db/schema";
import { nextStudentCodes } from "@/lib/server/accounts";
import { ApiError, inst, parseBody, route } from "@/lib/server/http";
import { createStudent, studentBody } from "@/lib/server/people";
import { logActivity } from "@/lib/server/services";

/** Bulk student import. The browser parses the CSV and posts normalised rows. */
export const POST = route(["institution_admin"], async (c) => {
  const instId = inst(c);
  const { rows } = await parseBody(c.req, z.object({ rows: z.array(z.record(z.string(), z.any())).min(1).max(500) }));
  const depts = await db.select().from(departments).where(eq(departments.institutionId, instId));
  const codes = await nextStudentCodes(instId, rows.length);
  const created: { name: string; email: string; password: string; studentCode: string }[] = [];
  const errors: { row: number; email?: string; message: string }[] = [];

  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    try {
      const dept = depts.find(
        (d) => d.code.toLowerCase() === String(r.department ?? "").toLowerCase() || d.name.toLowerCase() === String(r.department ?? "").toLowerCase(),
      );
      const parsed = studentBody.parse({
        name: r.name,
        email: r.email,
        phone: r.phone ?? "",
        gender: r.gender ?? "",
        dateOfBirth: r.dateOfBirth ?? "",
        guardianName: r.guardianName ?? "",
        guardianPhone: r.guardianPhone ?? "",
        guardianEmail: r.guardianEmail ?? "",
        departmentId: dept?.id ?? null,
        createParentAccount: Boolean(r.guardianEmail),
      });
      const res = await createStudent(instId, parsed, codes[i]);
      created.push({ name: parsed.name, email: parsed.email, password: res.credentials.password, studentCode: codes[i] });
    } catch (e) {
      const msg =
        e instanceof ApiError ? e.message : e instanceof z.ZodError ? e.issues.map((x) => `${x.path.join(".")}: ${x.message}`).join("; ") : "Could not import row";
      errors.push({ row: i + 2, email: String(r.email ?? ""), message: msg });
    }
  }
  if (created.length) await logActivity(c.user, "Bulk student import", "student", `${created.length} students imported`);
  void and;
  return { created, errors };
});
