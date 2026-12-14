"use client";

import { useState } from "react";
import { Ban, CheckCircle2, Eye, Megaphone, Pencil, Plus, UserPlus } from "lucide-react";
import { CredentialsModal } from "@/components/credentials";
import { useConfirm, useToast } from "@/components/feedback";
import { Badge, Button, Card, DataTable, EmptyState, FilterSelect, FormModal, KV, Modal, PageHeader, Pagination, SearchInput, Toolbar, type FieldDef } from "@/components/ui";
import { api, patch, post, put, useApi, useList } from "@/lib/api";
import { fmtDate } from "@/lib/shared";

/* eslint-disable @typescript-eslint/no-explicit-any */
const TYPES = ["school", "college", "university", "institute"].map((v) => ({ value: v, label: v[0].toUpperCase() + v.slice(1) }));
const PLANS = ["trial", "standard", "premium"].map((v) => ({ value: v, label: v[0].toUpperCase() + v.slice(1) }));

const baseFields: FieldDef[] = [
  { name: "name", label: "Institution name", required: true, full: true },
  { name: "type", label: "Type", type: "select", options: TYPES, required: true },
  { name: "plan", label: "Subscription plan", type: "select", options: PLANS, required: true },
  { name: "email", label: "Contact email", type: "email" },
  { name: "phone", label: "Phone", type: "tel" },
  { name: "city", label: "City" },
  { name: "country", label: "Country" },
  { name: "address", label: "Address", full: true },
  { name: "website", label: "Website" },
];
const adminFields: FieldDef[] = [
  { name: "adminName", label: "Administrator name" },
  { name: "adminEmail", label: "Administrator email", type: "email" },
  { name: "adminPassword", label: "Initial password", type: "password", hint: "Leave blank to auto-generate", full: true },
];

function Detail({ id, onClose, onAddAdmin }: { id: number | null; onClose: () => void; onAddAdmin: (id: number) => void }) {
  const { data } = useApi<any>(id ? `/api/institutions/${id}` : null);
  return (
    <Modal open={!!id} onClose={onClose} title={data?.name ?? "Institution"} description={data ? `Code ${data.code}` : undefined} size="lg">
      {!data ? <p className="text-sm text-zinc-500">Loading…</p> : (
        <div className="space-y-6">
          <dl className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            <KV label="Type" value={<span className="capitalize">{data.type}</span>} />
            <KV label="Status" value={<Badge status={data.status}>{data.status}</Badge>} />
            <KV label="Plan" value={<Badge status={data.plan}>{data.plan}</Badge>} />
            <KV label="Email" value={data.email} />
            <KV label="Phone" value={data.phone} />
            <KV label="Location" value={[data.city, data.country].filter(Boolean).join(", ")} />
            <KV label="Subscription ends" value={fmtDate(data.subscriptionEnds)} />
            <KV label="Attendance threshold" value={`${data.attendanceThreshold}%`} />
            <KV label="Pass mark" value={`${data.passPercentage}%`} />
          </dl>
          <div>
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-zinc-800">Administrators</h3>
              <Button size="sm" variant="secondary" onClick={() => onAddAdmin(data.id)}><UserPlus className="h-3.5 w-3.5" /> Assign administrator</Button>
            </div>
            {data.admins.length ? (
              <ul className="divide-y divide-zinc-100 rounded-lg border border-zinc-200">
                {data.admins.map((a: any) => (
                  <li key={a.id} className="flex items-center justify-between px-4 py-2.5">
                    <div><p className="text-sm font-medium text-zinc-800">{a.name}</p><p className="text-xs text-zinc-500">{a.email}</p></div>
                    <div className="text-right"><Badge status={a.status}>{a.status}</Badge><p className="mt-0.5 text-[11px] text-zinc-400">{a.lastLoginAt ? `Last login ${fmtDate(a.lastLoginAt)}` : "Never signed in"}</p></div>
                  </li>
                ))}
              </ul>
            ) : <p className="text-sm text-zinc-500">No administrators assigned.</p>}
          </div>
        </div>
      )}
    </Modal>
  );
}

export default function InstitutionsPage() {
  const toast = useToast();
  const confirm = useConfirm();
  const list = useList<any>("/api/institutions", { status: "" });
  const [create, setCreate] = useState(false);
  const [edit, setEdit] = useState<any>(null);
  const [view, setView] = useState<number | null>(null);
  const [adminFor, setAdminFor] = useState<number | null>(null);
  const [creds, setCreds] = useState<{ label: string; value: string }[] | null>(null);
  const [announce, setAnnounce] = useState(false);

  async function toggle(i: any) {
    const suspend = i.status !== "suspended";
    const ok = await confirm({
      title: suspend ? "Suspend institution?" : "Reactivate institution?",
      message: suspend ? `${i.name} users will be signed out and unable to log in until reactivated. Data is preserved.` : `${i.name} users will be able to sign in again.`,
      confirmLabel: suspend ? "Suspend" : "Reactivate",
      danger: suspend,
    });
    if (!ok) return;
    try {
      await patch(`/api/institutions/${i.id}`, { status: suspend ? "suspended" : "active" });
      toast.success(suspend ? "Institution suspended" : "Institution reactivated");
      list.reload();
    } catch (e) { toast.error((e as Error).message); }
  }

  return (
    <div>
      <PageHeader
        title="Institutions"
        description="Create, configure and monitor every tenant on the platform."
        actions={<>
          <Button variant="secondary" onClick={() => setAnnounce(true)}><Megaphone className="h-4 w-4" /> Announce</Button>
          <Button onClick={() => setCreate(true)}><Plus className="h-4 w-4" /> New institution</Button>
        </>}
      />
      <Card padded={false}>
        <Toolbar>
          <SearchInput value={list.search} onChange={list.setSearch} placeholder="Search name or code" />
          <FilterSelect value={list.filters.status} onChange={(v) => list.setFilter("status", v)} placeholder="All statuses" options={[{ value: "active", label: "Active" }, { value: "suspended", label: "Suspended" }, { value: "pending", label: "Pending" }]} />
        </Toolbar>
        <DataTable
          rows={list.rows}
          loading={list.loading}
          error={list.error}
          onRetry={list.reload}
          rowKey={(r) => r.id}
          empty={<EmptyState title="No institutions found" description="Adjust your filters or create a new institution." />}
          columns={[
            { header: "Institution", cell: (r) => <div><p className="font-medium text-zinc-900">{r.name}</p><p className="text-xs text-zinc-500">{r.code} · <span className="capitalize">{r.type}</span>{r.city ? ` · ${r.city}` : ""}</p></div> },
            { header: "Students", cell: (r) => r.students, hideOnMobile: true },
            { header: "Teachers", cell: (r) => r.teachers, hideOnMobile: true },
            { header: "Courses", cell: (r) => r.courses, hideOnMobile: true },
            { header: "Plan", cell: (r) => <div><Badge status={r.plan}>{r.plan}</Badge><p className="mt-0.5 text-[11px] text-zinc-400">to {fmtDate(r.subscriptionEnds)}</p></div> },
            { header: "Status", cell: (r) => <Badge status={r.status}>{r.status}</Badge> },
            {
              header: "",
              className: "text-right",
              cell: (r) => (
                <div className="flex justify-end gap-1">
                  <Button size="sm" variant="ghost" aria-label="View" title="View" onClick={() => setView(r.id)}><Eye className="h-4 w-4" /></Button>
                  <Button size="sm" variant="ghost" aria-label="Edit" title="Edit" onClick={async () => setEdit((await api(`/api/institutions/${r.id}`)).data)}><Pencil className="h-4 w-4" /></Button>
                  <Button size="sm" variant="ghost" aria-label={r.status === "suspended" ? "Reactivate" : "Suspend"} title={r.status === "suspended" ? "Reactivate" : "Suspend"} onClick={() => toggle(r)}>
                    {r.status === "suspended" ? <CheckCircle2 className="h-4 w-4 text-emerald-600" /> : <Ban className="h-4 w-4 text-red-500" />}
                  </Button>
                </div>
              ),
            },
          ]}
        />
        <Pagination meta={list.meta} onPage={list.setPage} />
      </Card>

      <FormModal open={create} onClose={() => setCreate(false)} title="New institution" description="Creates the tenant, a default academic session and an optional administrator." fields={[...baseFields, ...adminFields]} initial={{ type: "college", plan: "trial" }} submitLabel="Create institution" size="lg"
        onSubmit={async (v) => {
          const r = await post<any>("/api/institutions", v);
          setCreate(false);
          list.reload();
          toast.success("Institution created");
          if (r.data.credentials) setCreds([{ label: "Institution", value: r.data.institution.name }, { label: "Email", value: r.data.credentials.email }, { label: "Password", value: r.data.credentials.password }]);
        }} />
      {edit && (
        <FormModal open onClose={() => setEdit(null)} title={`Edit ${edit.name}`} fields={[...baseFields, { name: "status", label: "Status", type: "select", required: true, options: [{ value: "active", label: "Active" }, { value: "suspended", label: "Suspended" }, { value: "pending", label: "Pending" }] }]} initial={edit} submitLabel="Save changes" size="lg"
          onSubmit={async (v) => { await put(`/api/institutions/${edit.id}`, v); setEdit(null); list.reload(); toast.success("Institution updated"); }} />
      )}
      <Detail id={view} onClose={() => setView(null)} onAddAdmin={(id) => setAdminFor(id)} />
      <FormModal open={adminFor !== null} onClose={() => setAdminFor(null)} title="Assign administrator" fields={[{ name: "name", label: "Full name", required: true }, { name: "email", label: "Email", type: "email", required: true }, { name: "password", label: "Initial password", type: "password", hint: "Leave blank to auto-generate", full: true }]} submitLabel="Assign"
        onSubmit={async (v) => {
          const r = await post<any>(`/api/institutions/${adminFor}/admins`, v);
          setAdminFor(null); setView(null); list.reload();
          toast.success("Administrator assigned");
          setCreds([{ label: "Email", value: r.data.email }, { label: "Password", value: r.data.password }]);
        }} />
      <FormModal open={announce} onClose={() => setAnnounce(false)} title="Platform announcement" description="Sent as a notification to institution administrators." submitLabel="Send"
        fields={[{ name: "title", label: "Title", required: true, full: true }, { name: "message", label: "Message", type: "textarea", required: true }]}
        onSubmit={async (v) => { const r = await post<any>("/api/notifications", { ...v, audience: "institution_admins" }); setAnnounce(false); toast.success(`Announcement sent to ${r.data.sent} administrators`); }} />
      <CredentialsModal open={!!creds} onClose={() => setCreds(null)} rows={creds ?? []} />
    </div>
  );
}
