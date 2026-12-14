"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/auth-context";
import { useToast } from "@/components/feedback";
import { Badge, Button, Card, ErrorState, Input, PageHeader, Skeleton, Textarea } from "@/components/ui";
import { ApiClientError, put, useApi } from "@/lib/api";
import { ROLE_LABELS, fmtDate } from "@/lib/shared";

/* eslint-disable @typescript-eslint/no-explicit-any */
export default function ProfilePage() {
  const user = useAuth();
  const toast = useToast();
  const router = useRouter();
  const { data, loading, error, reload } = useApi<any>("/api/me");
  const [f, setF] = useState({ name: "", phone: "", bio: "" });
  const [pw, setPw] = useState({ currentPassword: "", newPassword: "", confirm: "" });
  const [errs, setErrs] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<"" | "profile" | "pw">("");

  useEffect(() => { if (data) setF({ name: data.name ?? "", phone: data.phone ?? "", bio: data.bio ?? "" }); }, [data]);

  if (loading) return <Skeleton className="h-72" />;
  if (error || !data) return <Card><ErrorState message={error ?? "Not found"} onRetry={reload} /></Card>;

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    if (f.name.trim().length < 2) return setErrs({ name: "Name is required" });
    setErrs({}); setBusy("profile");
    try { await put("/api/me", f); toast.success("Profile updated"); router.refresh(); reload(); } catch (err) { setErrs(err instanceof ApiClientError ? err.fields ?? {} : {}); toast.error((err as Error).message); }
    setBusy("");
  }
  async function savePw(e: React.FormEvent) {
    e.preventDefault();
    const local: Record<string, string> = {};
    if (!pw.currentPassword) local.currentPassword = "Enter your current password";
    if (pw.newPassword.length < 8) local.newPassword = "Password must be at least 8 characters";
    if (pw.newPassword !== pw.confirm) local.confirm = "Passwords do not match";
    setErrs(local);
    if (Object.keys(local).length) return;
    setBusy("pw");
    try { await put("/api/me", { ...f, currentPassword: pw.currentPassword, newPassword: pw.newPassword }); toast.success("Password changed"); setPw({ currentPassword: "", newPassword: "", confirm: "" }); } catch (err) { setErrs(err instanceof ApiClientError ? err.fields ?? {} : {}); toast.error((err as Error).message); }
    setBusy("");
  }

  return (
    <div>
      <PageHeader title="Profile & security" description="Manage your personal details and password." />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Personal information">
          <form onSubmit={saveProfile} noValidate className="space-y-4">
            <Input label="Full name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} error={errs.name} required />
            <Input label="Email" value={data.email} disabled hint="Contact your administrator to change your email" readOnly />
            <Input label="Phone" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} />
            <Textarea label="About" value={f.bio} onChange={(e) => setF({ ...f, bio: e.target.value })} />
            <div className="flex items-center justify-between pt-1">
              <div className="text-xs text-zinc-500"><Badge tone="brand">{ROLE_LABELS[user.role]}</Badge> <span className="ml-2">Member since {fmtDate(data.createdAt)}</span></div>
              <Button type="submit" loading={busy === "profile"}>Save changes</Button>
            </div>
          </form>
        </Card>
        <Card title="Change password">
          <form onSubmit={savePw} noValidate className="space-y-4">
            <Input label="Current password" type="password" autoComplete="current-password" value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} error={errs.currentPassword} />
            <Input label="New password" type="password" autoComplete="new-password" value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} error={errs.newPassword} hint="At least 8 characters" />
            <Input label="Confirm new password" type="password" autoComplete="new-password" value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} error={errs.confirm} />
            <div className="flex justify-end"><Button type="submit" loading={busy === "pw"}>Update password</Button></div>
          </form>
          <p className="mt-4 border-t border-zinc-100 pt-4 text-xs text-zinc-500">Last sign-in: {data.lastLoginAt ? fmtDate(data.lastLoginAt) : "—"}{data.institutionName ? ` · ${data.institutionName}` : ""}</p>
        </Card>
      </div>
    </div>
  );
}
