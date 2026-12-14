"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button, Input } from "@/components/ui";
import { ApiClientError, post } from "@/lib/api";

const DEMO = [
  { role: "Super Admin", email: "superadmin@ricozedu.com", password: "Admin@12345" },
  { role: "Institution Admin", email: "admin@nbu.edu", password: "Password@123" },
  { role: "Teacher", email: "teacher@nbu.edu", password: "Password@123" },
  { role: "Student", email: "student@nbu.edu", password: "Password@123" },
  { role: "Parent", email: "parent@nbu.edu", password: "Password@123" },
];

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const local: Record<string, string> = {};
    if (!/^\S+@\S+\.\S+$/.test(email)) local.email = "Enter a valid email address";
    if (!password) local.password = "Password is required";
    setErrors(local);
    if (Object.keys(local).length) return;
    setBusy(true);
    try {
      await post("/api/auth/login", { email, password });
      router.push("/dashboard");
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
      if (err instanceof ApiClientError && err.fields) setErrors(err.fields);
      setBusy(false);
    }
  }

  return (
    <div>
      <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">Sign in</h1>
      <p className="mt-1.5 text-sm text-zinc-500">Welcome back. Enter your credentials to continue.</p>
      <form onSubmit={submit} noValidate className="mt-8 space-y-4">
        {error && <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>}
        <Input label="Email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} error={errors.email} required />
        <Input label="Password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} error={errors.password} required />
        <div className="flex justify-end">
          <Link href="/forgot-password" className="text-xs font-medium text-brand-700 hover:underline">Forgot password?</Link>
        </div>
        <Button type="submit" loading={busy} className="w-full">Sign in</Button>
      </form>
      <p className="mt-6 text-center text-sm text-zinc-500">
        New institution? <Link href="/register" className="font-medium text-brand-700 hover:underline">Create a workspace</Link>
      </p>

      <div className="mt-8 rounded-xl border border-zinc-200 bg-zinc-50 p-4">
        <p className="text-xs font-medium text-zinc-600">Demo workspace · Northbridge University</p>
        <div className="mt-2 grid grid-cols-2 gap-1.5">
          {DEMO.map((d) => (
            <button key={d.role} type="button" onClick={() => { setEmail(d.email); setPassword(d.password); setErrors({}); }} className="rounded-md border border-zinc-200 bg-white px-2 py-1.5 text-left text-xs text-zinc-600 hover:border-brand-300 hover:text-brand-800">
              {d.role}
            </button>
          ))}
        </div>
        <p className="mt-2 text-[11px] text-zinc-400">Click a role to fill the credentials, then sign in.</p>
      </div>
    </div>
  );
}
