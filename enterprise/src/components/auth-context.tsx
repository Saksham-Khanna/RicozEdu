"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { SessionUser } from "@/lib/shared";

const AuthCtx = createContext<SessionUser | null>(null);

export function AuthProvider({ user, children }: { user: SessionUser; children: ReactNode }) {
  return <AuthCtx.Provider value={user}>{children}</AuthCtx.Provider>;
}

export function useAuth(): SessionUser {
  const u = useContext(AuthCtx);
  if (!u) throw new Error("AuthProvider missing");
  return u;
}
