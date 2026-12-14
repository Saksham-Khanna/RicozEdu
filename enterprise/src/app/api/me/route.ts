import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { institutions, users } from "@/db/schema";
import { hashPassword } from "@/lib/server/accounts";
import { ApiError, parseBody, route } from "@/lib/server/http";
import { name, optStr, password } from "@/lib/server/services";

export const dynamic = "force-dynamic";

async function profile(id: number) {
  const [u] = await db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      role: users.role,
      phone: users.phone,
      bio: users.bio,
      lastLoginAt: users.lastLoginAt,
      createdAt: users.createdAt,
      institutionId: users.institutionId,
      institutionName: institutions.name,
    })
    .from(users)
    .leftJoin(institutions, eq(institutions.id, users.institutionId))
    .where(eq(users.id, id));
  return u;
}

export const GET = route("any", async (c) => profile(c.user.id));

export const PUT = route("any", async (c) => {
  const body = await parseBody(
    c.req,
    z.object({
      name,
      phone: optStr,
      bio: optStr,
      currentPassword: z.string().optional(),
      newPassword: z.string().optional(),
    }),
  );
  const patch: Partial<typeof users.$inferInsert> = { name: body.name, phone: body.phone, bio: body.bio, updatedAt: new Date() };
  if (body.newPassword) {
    password.parse(body.newPassword);
    const [u] = await db.select().from(users).where(eq(users.id, c.user.id));
    if (!body.currentPassword || !(await bcrypt.compare(body.currentPassword, u.passwordHash))) {
      throw new ApiError(422, "Current password is incorrect", { currentPassword: "Current password is incorrect" });
    }
    patch.passwordHash = await hashPassword(body.newPassword);
  }
  await db.update(users).set(patch).where(eq(users.id, c.user.id));
  return profile(c.user.id);
});
