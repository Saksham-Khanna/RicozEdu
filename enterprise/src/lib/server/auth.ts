import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users, institutions } from "@/db/schema";
import type { Role, SessionUser } from "@/lib/shared";

export const COOKIE_NAME = "ricoz_token";
const MAX_AGE = 60 * 60 * 24 * 7;

function secret() {
  return new TextEncoder().encode(process.env.JWT_SECRET || "ricozedu-development-secret-change-me-in-production");
}

export async function signToken(uid: number) {
  return new SignJWT({ uid })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE}s`)
    .sign(secret());
}

export async function setSessionCookie(token: string) {
  (await cookies()).set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.COOKIE_SECURE === "true",
    path: "/",
    maxAge: MAX_AGE,
  });
}

export async function clearSessionCookie() {
  (await cookies()).set(COOKIE_NAME, "", { httpOnly: true, path: "/", maxAge: 0 });
}

/** Resolves the authenticated user from the JWT cookie, re-validating against the database. */
export async function getSessionUser(): Promise<SessionUser | null> {
  const token = (await cookies()).get(COOKIE_NAME)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret());
    const uid = Number(payload.uid);
    if (!uid) return null;
    const [row] = await db
      .select({
        id: users.id,
        name: users.name,
        email: users.email,
        role: users.role,
        status: users.status,
        institutionId: users.institutionId,
        institutionName: institutions.name,
        institutionStatus: institutions.status,
      })
      .from(users)
      .leftJoin(institutions, eq(users.institutionId, institutions.id))
      .where(eq(users.id, uid))
      .limit(1);
    if (!row || row.status !== "active") return null;
    if (row.institutionId && row.institutionStatus === "suspended") return null;
    return {
      id: row.id,
      name: row.name,
      email: row.email,
      role: row.role as Role,
      institutionId: row.institutionId,
      institutionName: row.institutionName,
    };
  } catch {
    return null;
  }
}

export function homeFor(): string {
  return "/dashboard";
}
