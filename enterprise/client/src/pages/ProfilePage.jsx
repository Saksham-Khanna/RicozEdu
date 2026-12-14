import { useState } from "react";
import { useAuth } from "@/context/auth-context";
import { useToast } from "@/components/feedback";
import { Button, Card, Input, PageHeader, Textarea } from "@/components/ui";
import { put } from "@/services/api";

export default function ProfilePage() {
  const user = useAuth();
  const toast = useToast();
  const [v, setV] = useState({ name: user.name, phone: user.phone || "", bio: user.bio || "", currentPassword: "", newPassword: "" });
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setV((x) => ({ ...x, [k]: e.target.value }));

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    try {
      await put("/api/me", v);
      toast.success("Profile updated successfully");
    } catch (err) {
      toast.error(err.message);
    }
    setBusy(false);
  }

  return (
    <div>
      <PageHeader title="Profile & Security" description="Update your personal details and change your password." />
      <Card className="max-w-2xl">
        <form onSubmit={submit} className="space-y-4">
          <Input label="Full Name" value={v.name} onChange={set("name")} required />
          <Input label="Email Address" value={user.email} disabled />
          <Input label="Phone Number" value={v.phone} onChange={set("phone")} />
          <Textarea label="Bio / About" value={v.bio} onChange={set("bio")} />
          <div className="border-t border-zinc-100 pt-4">
            <h3 className="text-sm font-semibold text-zinc-900 mb-3">Change Password</h3>
            <div className="space-y-4">
              <Input label="Current Password" type="password" value={v.currentPassword} onChange={set("currentPassword")} />
              <Input label="New Password" type="password" value={v.newPassword} onChange={set("newPassword")} hint="At least 8 characters" />
            </div>
          </div>
          <div className="flex justify-end pt-4">
            <Button type="submit" loading={busy}>Save changes</Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
