import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { AuthProvider } from "@/components/auth-context";
import { Shell } from "@/components/shell";
import { getSessionUser } from "@/lib/server/auth";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: ReactNode }) {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  return (
    <AuthProvider user={user}>
      <Shell>{children}</Shell>
    </AuthProvider>
  );
}
