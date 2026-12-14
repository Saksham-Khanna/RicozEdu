import { z } from "zod";
import { createUserAccount, getInstitution } from "@/lib/server/accounts";
import { ok, idParam, parseBody, route } from "@/lib/server/http";
import { email, logActivity, name } from "@/lib/server/services";

/** Assigns an additional administrator to an institution. */
export const POST = route(["super_admin"], async (c) => {
  const id = idParam(c);
  const inst = await getInstitution(id);
  const b = await parseBody(c.req, z.object({ name, email, password: z.string().min(8).optional().or(z.literal("")) }));
  const r = await createUserAccount({
    institutionId: id,
    email: b.email,
    name: b.name,
    role: "institution_admin",
    password: b.password || null,
  });
  await logActivity(c.user, "Administrator assigned", "user", `${b.name} → ${inst.name}`, id);
  return ok({ id: r.user.id, email: b.email, password: r.plainPassword }, undefined, 201);
});
