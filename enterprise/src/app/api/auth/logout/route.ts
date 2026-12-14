import { clearSessionCookie } from "@/lib/server/auth";
import { publicRoute } from "@/lib/server/http";

export const POST = publicRoute(async () => {
  await clearSessionCookie();
  return { loggedOut: true };
});
