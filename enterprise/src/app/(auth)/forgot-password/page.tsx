"use client";

import Link from "next/link";
import { useState } from "react";
import { Button, Input } from "@/components/ui";
import { post } from "@/lib/api";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ message: string; resetPath?: string } | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(email)) return setError("Enter a valid email address");
    setError("");
    setBusy(true);
    try {
      const r = await post<{ message: string; resetPath?: string }>("/api/auth/forgot-password", { email });
      setResult(r.data);
    } catch (err) {
      setError((err as Error).message);
    }
    setBusy(false);
  }

  return (
    <div>
      <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">Reset your password</h1>
      <p className="mt-1.5 text-sm text-zinc-500">Enter the email linked to your account and we will issue a reset link.</p>
      {result ? (
        <div className="mt-8 space-y-4">
          <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">{result.message}</div>
          {result.resetPath && (
            <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-3 text-sm">
              <p className="text-xs text-zinc-500">No mail server is configured, so the link is shown here (valid for 1 hour):</p>
              <Link href={result.resetPath} className="mt-1 block font-medium text-brand-700 hover:underline">Open password reset page →</Link>
            </div>
          )}
        </div>
      ) : (
        <form onSubmit={submit} noValidate className="mt-8 space-y-4">
          <Input label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} error={error} required />
          <Button type="submit" loading={busy} className="w-full">Send reset link</Button>
        </form>
      )}
      <p className="mt-6 text-center text-sm text-zinc-500">
        <Link href="/login" className="font-medium text-brand-700 hover:underline">Back to sign in</Link>
      </p>
    </div>
  );
}
