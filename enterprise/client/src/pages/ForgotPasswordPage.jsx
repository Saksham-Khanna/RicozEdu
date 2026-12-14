import { Link } from "react-router-dom";
import { useState } from "react";
import { Button, Input } from "@/components/ui";
import { post } from "@/services/api";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      setError("Enter a valid email address");
      return;
    }
    setError("");
    setBusy(true);
    try {
      await post("/api/auth/forgot-password", { email });
      setSent(true);
    } catch (err) {
      setError(err.message);
    }
    setBusy(false);
  }

  return (
    <div>
      <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">Reset password</h1>
      <p className="mt-1.5 text-sm text-zinc-500">Enter your email address and we will send you instructions to reset your password.</p>
      {sent ? (
        <div className="mt-8 rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
          If an account with that email exists, reset instructions have been sent.
          <div className="mt-4">
            <Link to="/login" className="font-medium text-brand-700 hover:underline">Return to sign in</Link>
          </div>
        </div>
      ) : (
        <form onSubmit={submit} noValidate className="mt-8 space-y-4">
          {error && <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>}
          <Input label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          <Button type="submit" loading={busy} className="w-full">Send reset instructions</Button>
          <p className="text-center text-sm text-zinc-500">
            Remembered your password? <Link to="/login" className="font-medium text-brand-700 hover:underline">Sign in</Link>
          </p>
        </form>
      )}
    </div>
  );
}
