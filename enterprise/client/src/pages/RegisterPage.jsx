import { Link, useNavigate } from "react-router-dom";
import { useState } from "react";
import { Button, Input, Select } from "@/components/ui";
import { ApiClientError, post } from "@/services/api";

const INSTITUTION_TYPES = [
  { value: "school", label: "School (Classes & Sections)" },
  { value: "college", label: "College (Departments & Batches)" },
  { value: "university", label: "University (Programs & Semesters)" },
  { value: "institute", label: "Coaching Institute (Batches & Courses)" },
];

const BILLING_CYCLES = [
  { value: "monthly", label: "Monthly Subscription" },
  { value: "yearly", label: "Yearly Subscription (Save 20%)" },
];

export default function RegisterPage() {
  const navigate = useNavigate();
  const [v, setV] = useState({ institutionName: "", institutionType: "college", billingCycle: "monthly", country: "", adminName: "", email: "", password: "", code: "NBU" });
  const [errors, setErrors] = useState({});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setV((x) => ({ ...x, [k]: e.target.value }));

  async function submit(e) {
    e.preventDefault();
    const local = {};
    if (v.institutionName.trim().length < 3) local.institutionName = "Institution name is required";
    if (v.adminName.trim().length < 2) local.adminName = "Your name is required";
    if (!/^\S+@\S+\.\S+$/.test(v.email)) local.email = "Enter a valid email address";
    if (v.password.length < 8) local.password = "Password must be at least 8 characters";
    setErrors(local);
    setError("");
    if (Object.keys(local).length) return;
    setBusy(true);
    try {
      await post("/api/auth/register", {
        name: v.adminName,
        email: v.email,
        password: v.password,
        institutionName: v.institutionName,
        code: v.code.toUpperCase(),
        type: v.institutionType,
        billingCycle: v.billingCycle,
      });
      window.location.href = "/dashboard";
    } catch (err) {
      setError(err.message);
      if (err instanceof ApiClientError && err.fields) setErrors(err.fields);
      setBusy(false);
    }
  }

  return (
    <div>
      <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">Create your Common Core workspace</h1>
      <p className="mt-1.5 text-sm text-zinc-500">Register your institution (School, College, University, or Institute). 30-day trial included.</p>
      <form onSubmit={submit} noValidate className="mt-8 space-y-4">
        {error && <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>}
        <Input label="Institution name" value={v.institutionName} onChange={set("institutionName")} error={errors.institutionName} required />
        <div className="grid grid-cols-2 gap-3">
          <Input label="Institution Code (e.g. ABC)" value={v.code} onChange={set("code")} required />
          <Select label="Institution Type" value={v.institutionType} onChange={set("institutionType")} options={INSTITUTION_TYPES} />
        </div>
        <Select label="Billing Cycle" value={v.billingCycle} onChange={set("billingCycle")} options={BILLING_CYCLES} />
        <Input label="Your name" value={v.adminName} onChange={set("adminName")} error={errors.adminName} required />
        <Input label="Work email" type="email" value={v.email} onChange={set("email")} error={errors.email} required />
        <Input label="Password" type="password" value={v.password} onChange={set("password")} error={errors.password} hint="At least 8 characters" required />
        <Button type="submit" loading={busy} className="w-full">Create workspace</Button>
      </form>
      <p className="mt-6 text-center text-sm text-zinc-500">
        Already registered? <Link to="/login" className="font-medium text-brand-700 hover:underline">Sign in</Link>
      </p>
    </div>
  );
}
