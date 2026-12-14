"use client";

import Link from "next/link";
import { useState } from "react";
import { Button, Input } from "@/components/ui";
import { post } from "@/lib/api";

export default function ResetForm({ token }: { token: string }) {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (password.length < 8) return setError("Password must be at least 8 characters");
    if (password !== confirm) return setError("Passwords do not match");
    setError("");
    setBusy(true);
    try {
      await post("/api/auth/reset-password", { token, password });
      setDone(true);
    } catch (err) {
      setError((err as Error).message);
    }
    setBusy(false);
  }

  return (
    <div>
      <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">Choose a new password</h1>
      {!token ? (
        <p className="mt-4 text-sm text-red-600">This reset link is missing its token. Request a new one.</p>
      ) : done ? (
        <div className="mt-6 space-y-4">
          <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">Password updated successfully.</div>
          <Link href="/login"><Button className="w-full">Continue to sign in</Button></Link>
        </div>
      ) : (
        <form onSubmit={submit} noValidate className="mt-8 space-y-4">
          {error && <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>}
          <Input label="New password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          <Input label="Confirm password" type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} required />
          <Button type="submit" loading={busy} className="w-full">Update password</Button>
        </form>
      )}
      <p className="mt-6 text-center text-sm text-zinc-500">
        <Link href="/forgot-password" className="font-medium text-brand-700 hover:underline">Request a new link</Link>
      </p>
    </div>
  );
}
