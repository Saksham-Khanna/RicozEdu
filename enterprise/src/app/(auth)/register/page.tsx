"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button, Input, Select } from "@/components/ui";
import { ApiClientError, post } from "@/lib/api";

export default function RegisterPage() {
  const router = useRouter();
  const [v, setV] = useState({ institutionName: "", institutionType: "college", country: "", adminName: "", email: "", password: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setV((x) => ({ ...x, [k]: e.target.value }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const local: Record<string, string> = {};
    if (v.institutionName.trim().length < 3) local.institutionName = "Institution name is required";
    if (v.adminName.trim().length < 2) local.adminName = "Your name is required";
    if (!/^\S+@\S+\.\S+$/.test(v.email)) local.email = "Enter a valid email address";
    if (v.password.length < 8) local.password = "Password must be at least 8 characters";
    setErrors(local);
    setError("");
    if (Object.keys(local).length) return;
    setBusy(true);
    try {
      await post("/api/auth/register", v);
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
      <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">Create your workspace</h1>
      <p className="mt-1.5 text-sm text-zinc-500">Register your institution and become its first administrator. 30-day trial included.</p>
      <form onSubmit={submit} noValidate className="mt-8 space-y-4">
        {error && <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>}
        <Input label="Institution name" value={v.institutionName} onChange={set("institutionName")} error={errors.institutionName} required />
        <div className="grid grid-cols-2 gap-3">
          <Select label="Type" value={v.institutionType} onChange={set("institutionType")} options={[{ value: "school", label: "School" }, { value: "college", label: "College" }, { value: "university", label: "University" }, { value: "institute", label: "Institute" }]} />
          <Input label="Country" value={v.country} onChange={set("country")} />
        </div>
        <Input label="Your name" value={v.adminName} onChange={set("adminName")} error={errors.adminName} required />
        <Input label="Work email" type="email" value={v.email} onChange={set("email")} error={errors.email} required />
        <Input label="Password" type="password" value={v.password} onChange={set("password")} error={errors.password} hint="At least 8 characters" required />
        <Button type="submit" loading={busy} className="w-full">Create workspace</Button>
      </form>
      <p className="mt-6 text-center text-sm text-zinc-500">
        Already registered? <Link href="/login" className="font-medium text-brand-700 hover:underline">Sign in</Link>
      </p>
    </div>
  );
}
