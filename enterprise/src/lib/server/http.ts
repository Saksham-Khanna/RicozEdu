import { NextRequest, NextResponse } from "next/server";
import { ZodError, type ZodType } from "zod";
import { getSessionUser } from "./auth";
import type { Role, SessionUser } from "@/lib/shared";

export class ApiError extends Error {
  status: number;
  fields?: Record<string, string>;
  constructor(status: number, message: string, fields?: Record<string, string>) {
    super(message);
    this.status = status;
    this.fields = fields;
  }
}

export function ok(data: unknown, meta?: Record<string, unknown>, status = 200) {
  return NextResponse.json({ success: true, data, ...(meta ? { meta } : {}) }, { status });
}

export function fail(status: number, message: string, fields?: Record<string, string>) {
  return NextResponse.json({ success: false, error: { message, fields } }, { status });
}

export function handleError(e: unknown) {
  if (e instanceof ApiError) return fail(e.status, e.message, e.fields);
  if (e instanceof ZodError) {
    const fields: Record<string, string> = {};
    for (const issue of e.issues) {
      const key = issue.path.join(".") || "_";
      if (!fields[key]) fields[key] = issue.message;
    }
    const first = Object.entries(fields)[0];
    return fail(422, first ? `${first[0] === "_" ? "" : first[0] + ": "}${first[1]}` : "Validation failed", fields);
  }
  const err = e as { code?: string; message?: string; cause?: { code?: string; constraint?: string } };
  const code = err.code ?? err.cause?.code;
  if (code === "23505") return fail(409, "A record with the same unique value already exists");
  if (code === "23503") return fail(409, "This record is linked to other data and cannot be changed that way");
  console.error("[api]", e);
  return fail(500, "Something went wrong on the server");
}

export type Ctx = {
  req: NextRequest;
  user: SessionUser;
  params: Record<string, string>;
  query: URLSearchParams;
};

type RouteCtx = { params: Promise<Record<string, string>> };

/** Authenticated + role-authorised route wrapper. */
export function route(roles: Role[] | "any", fn: (c: Ctx) => Promise<unknown>) {
  return async (req: NextRequest, ctx: RouteCtx) => {
    try {
      const user = await getSessionUser();
      if (!user) throw new ApiError(401, "Authentication required");
      if (roles !== "any" && !roles.includes(user.role)) {
        throw new ApiError(403, "You do not have permission to perform this action");
      }
      const params = (await ctx.params) ?? {};
      const res = await fn({ req, user, params, query: req.nextUrl.searchParams });
      if (res instanceof Response) return res;
      return ok(res);
    } catch (e) {
      return handleError(e);
    }
  };
}

/** Unauthenticated route wrapper (login, register, ...). */
export function publicRoute(fn: (req: NextRequest) => Promise<unknown>) {
  return async (req: NextRequest) => {
    try {
      const res = await fn(req);
      if (res instanceof Response) return res;
      return ok(res);
    } catch (e) {
      return handleError(e);
    }
  };
}

export async function parseBody<T>(req: Request, schema: ZodType<T>): Promise<T> {
  let json: unknown;
  try {
    json = await req.json();
  } catch {
    throw new ApiError(400, "Invalid JSON body");
  }
  return schema.parse(json);
}

export function paging(q: URLSearchParams, defLimit = 10) {
  const page = Math.max(1, Number(q.get("page")) || 1);
  const limit = Math.min(100, Math.max(1, Number(q.get("limit")) || defLimit));
  return { page, limit, offset: (page - 1) * limit };
}

export function pageMeta(total: number, page: number, limit: number) {
  return { total, page, limit, pages: Math.max(1, Math.ceil(total / limit)) };
}

export function idParam(c: Ctx, key = "id"): number {
  const n = Number(c.params[key]);
  if (!Number.isInteger(n) || n <= 0) throw new ApiError(400, "Invalid id");
  return n;
}

/** Institution id the caller is bound to. Throws for platform-level users. */
export function inst(c: Ctx): number {
  if (!c.user.institutionId) throw new ApiError(403, "This action requires an institution account");
  return c.user.institutionId;
}

// ------- simple in-memory rate limiter -------
const hits = new Map<string, number[]>();
export function rateLimit(req: Request, key: string, max: number, windowMs: number) {
  const ip = (req.headers.get("x-forwarded-for") ?? "local").split(",")[0].trim();
  const k = `${key}:${ip}`;
  const now = Date.now();
  const arr = (hits.get(k) ?? []).filter((t) => now - t < windowMs);
  if (arr.length >= max) throw new ApiError(429, "Too many requests. Please try again later.");
  arr.push(now);
  hits.set(k, arr);
}
