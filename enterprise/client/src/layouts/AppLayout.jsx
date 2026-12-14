import { useEffect, useState } from "react";
import { Outlet, useNavigate } from "react-router-dom";
import { AuthProvider } from "@/context/auth-context";
import { Shell } from "@/components/shell";
import { api } from "@/services/api";
import { Skeleton } from "@/components/ui";

export default function AppLayout() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    api("/api/me")
      .then((r) => {
        setUser(r.data);
        setLoading(false);
      })
      .catch(() => {
        navigate("/login");
      });
  }, [navigate]);

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <Skeleton className="h-12 w-48" />
      </div>
    );
  }

  if (!user) return null;

  return (
    <AuthProvider user={user}>
      <Shell>
        <Outlet />
      </Shell>
    </AuthProvider>
  );
}
