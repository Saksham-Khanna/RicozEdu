"use client";

import { useState } from "react";
import { Pencil, Plus, Star, Trash2 } from "lucide-react";
import { useAuth } from "@/components/auth-context";
import { useConfirm, useToast } from "@/components/feedback";
import { Badge, Button, Card, DataTable, ErrorState, FormModal, KV, PageHeader, Skeleton, Tabs, type FieldDef } from "@/components/ui";
import { del, post, put, useApi } from "@/lib/api";
import { fmtDate } from "@/lib/shared";

/* eslint-disable @typescript-eslint/no-explicit-any */
const profileFields: FieldDef[] = [
  { name: "name", label: "Institution name", required: true, full: true },
  { name: "type", label: "Type", type: "select", required: true, options: ["school", "college", "university", "institute"].map((v) => ({ value: v, label: v[0].toUpperCase() + v.slice(1) })) },
  { name: "email", label: "Contact email", type: "email" },
  { name: "phone", label: "Phone", type: "tel" },
  { name: "website", label: "Website" },
  { name: "city", label: "City" },
  { name: "country", label: "Country" },
  { name: "address", label: "Address", full: true },
];
const configFields: FieldDef[] = [
  { name: "attendanceThreshold", label: "Minimum attendance (%)", type: "number", min: 0, max: 100, required: true, hint: "Students below this receive alerts" },
  { name: "passPercentage", label: "Pass mark (%)", type: "number", min: 1, max: 100, required: true },
  { name: "gradingScheme", label: "Grading scheme", type: "select", required: true, options: [{ value: "letter", label: "Letter grades (A+ … F)" }, { value: "percentage", label: "Percentage" }, { value: "gpa", label: "GPA" }] },
];
const sessionFields: FieldDef[] = [
  { name: "name", label: "Session name", required: true, placeholder: "2026/2027", full: true },
  { name: "startDate", label: "Start date", type: "date", required: true },
  { name: "endDate", label: "End date", type: "date", required: true },
  { name: "isCurrent", label: "Set as the current session", type: "checkbox", full: true },
];

export default function InstitutionPage() {
  const user = useAuth();
  const toast = useToast();
  const confirm = useConfirm();
  const inst = useApi<any>(`/api/institutions/${user.institutionId}`);
  const sessions = useApi<any[]>("/api/sessions");
  const [tab, setTab] = useState("profile");
  const [modal, setModal] = useState<"profile" | "config" | null>(null);
  const [sess, setSess] = useState<any | "new" | null>(null);

  if (inst.loading) return <Skeleton className="h-72" />;
  if (inst.error || !inst.data) return <Card><ErrorState message={inst.error ?? "Not found"} onRetry={inst.reload} /></Card>;
  const i = inst.data;
  const save = (extra: string[]) => async (v: any) => {
    const body = { ...profileFields.reduce((a, f) => ({ ...a, [f.name]: i[f.name] ?? "" }), {}), ...configFields.reduce((a, f) => ({ ...a, [f.name]: i[f.name] }), {}), ...v };
    void extra;
    await put(`/api/institutions/${i.id}`, body);
    setModal(null);
    inst.reload();
    toast.success("Institution settings saved");
  };

  return (
    <div>
      <PageHeader title="Institution" description="Profile, academic configuration and sessions for your institution." />
      <Tabs value={tab} onChange={setTab} tabs={[{ value: "profile", label: "Profile" }, { value: "config", label: "Academic configuration" }, { value: "sessions", label: "Academic sessions", count: sessions.data?.length }, { value: "subscription", label: "Subscription" }]} />

      {tab === "profile" && (
        <Card title={i.name} action={<Button size="sm" variant="secondary" onClick={() => setModal("profile")}><Pencil className="h-3.5 w-3.5" /> Edit</Button>}>
          <dl className="grid grid-cols-2 gap-5 sm:grid-cols-3">
            <KV label="Institution code" value={<span className="font-mono">{i.code}</span>} />
            <KV label="Type" value={<span className="capitalize">{i.type}</span>} />
            <KV label="Status" value={<Badge status={i.status}>{i.status}</Badge>} />
            <KV label="Email" value={i.email} />
            <KV label="Phone" value={i.phone} />
            <KV label="Website" value={i.website} />
            <KV label="Location" value={[i.city, i.country].filter(Boolean).join(", ")} />
            <KV label="Address" value={i.address} />
          </dl>
          <h3 className="mt-8 mb-3 text-sm font-semibold text-zinc-800">Institution administrators</h3>
          <ul className="divide-y divide-zinc-100 rounded-lg border border-zinc-200">
            {i.admins.map((a: any) => (
              <li key={a.id} className="flex items-center justify-between px-4 py-2.5"><div><p className="text-sm font-medium text-zinc-800">{a.name}</p><p className="text-xs text-zinc-500">{a.email}</p></div><Badge status={a.status}>{a.status}</Badge></li>
            ))}
          </ul>
        </Card>
      )}

      {tab === "config" && (
        <Card title="Academic configuration" action={<Button size="sm" variant="secondary" onClick={() => setModal("config")}><Pencil className="h-3.5 w-3.5" /> Edit</Button>}>
          <dl className="grid grid-cols-2 gap-5 sm:grid-cols-3">
            <KV label="Minimum attendance" value={`${i.attendanceThreshold}%`} />
            <KV label="Pass mark" value={`${i.passPercentage}%`} />
            <KV label="Grading scheme" value={<span className="capitalize">{i.gradingScheme}</span>} />
          </dl>
          <p className="mt-6 text-xs text-zinc-500">The attendance threshold drives alerts to students and parents, and the at-risk lists in Reports. The pass mark drives pass-rate analytics.</p>
        </Card>
      )}

      {tab === "sessions" && (
        <Card padded={false} title="Academic sessions" action={<Button size="sm" onClick={() => setSess("new")}><Plus className="h-3.5 w-3.5" /> New session</Button>}>
          <DataTable
            rows={sessions.data ?? []}
            loading={sessions.loading}
            error={sessions.error}
            onRetry={sessions.reload}
            rowKey={(r) => r.id}
            columns={[
              { header: "Session", cell: (r) => <span className="font-medium text-zinc-900">{r.name}</span> },
              { header: "Start", cell: (r) => fmtDate(r.startDate) },
              { header: "End", cell: (r) => fmtDate(r.endDate) },
              { header: "Status", cell: (r) => (r.isCurrent ? <Badge tone="green">Current</Badge> : <Badge>Past / upcoming</Badge>) },
              {
                header: "",
                className: "text-right",
                cell: (r) => (
                  <div className="flex justify-end gap-1">
                    {!r.isCurrent && (
                      <Button size="sm" variant="ghost" title="Make current" aria-label="Make current" onClick={async () => { await put(`/api/sessions/${r.id}`, { ...r, isCurrent: true }).catch((e) => toast.error(e.message)); sessions.reload(); toast.success("Current session updated"); }}><Star className="h-4 w-4" /></Button>
                    )}
                    <Button size="sm" variant="ghost" aria-label="Edit" onClick={() => setSess(r)}><Pencil className="h-4 w-4" /></Button>
                    <Button size="sm" variant="ghost" aria-label="Delete" onClick={async () => {
                      if (!(await confirm({ title: "Delete session?", message: `Courses linked to ${r.name} will keep working but lose their session.`, confirmLabel: "Delete", danger: true }))) return;
                      try { await del(`/api/sessions/${r.id}`); sessions.reload(); toast.success("Session deleted"); } catch (e) { toast.error((e as Error).message); }
                    }}><Trash2 className="h-4 w-4 text-red-500" /></Button>
                  </div>
                ),
              },
            ]}
          />
        </Card>
      )}

      {tab === "subscription" && (
        <Card title="Subscription">
          <dl className="grid grid-cols-2 gap-5 sm:grid-cols-3">
            <KV label="Plan" value={<Badge status={i.plan}>{i.plan}</Badge>} />
            <KV label="Renews / ends" value={fmtDate(i.subscriptionEnds)} />
            <KV label="Account status" value={<Badge status={i.status}>{i.status}</Badge>} />
          </dl>
          <p className="mt-6 text-xs text-zinc-500">Plan changes are handled by the RicozEdu platform team. Contact support to upgrade.</p>
        </Card>
      )}

      {modal === "profile" && <FormModal open onClose={() => setModal(null)} title="Edit institution profile" fields={profileFields} initial={i} onSubmit={save([])} size="lg" />}
      {modal === "config" && <FormModal open onClose={() => setModal(null)} title="Academic configuration" fields={configFields} initial={i} onSubmit={save([])} />}
      {sess && (
        <FormModal open onClose={() => setSess(null)} title={sess === "new" ? "New academic session" : "Edit session"} fields={sessionFields} initial={sess === "new" ? {} : sess} submitLabel="Save session"
          onSubmit={async (v) => {
            if (sess === "new") await post("/api/sessions", v); else await put(`/api/sessions/${sess.id}`, v);
            setSess(null); sessions.reload(); toast.success("Session saved");
          }} />
      )}
    </div>
  );
}
