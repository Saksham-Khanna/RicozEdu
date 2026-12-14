import { createContext, useContext } from "react";

const AuthCtx = createContext(null);

export function AuthProvider({ user, children }) {
  return <AuthCtx.Provider value={user}>{children}</AuthCtx.Provider>;
}

export function useAuth() {
  const u = useContext(AuthCtx);
  if (!u) throw new Error("AuthProvider missing");
  return u;
}
