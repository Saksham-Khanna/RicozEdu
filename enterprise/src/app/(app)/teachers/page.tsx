"use client";

import { useState } from "react";
import Link from "next/link";
import { Download, Eye, Pencil, Plus, Trash2 } from "lucide-react";
import { useAuth } from "@/components/auth-context";
import { CredentialsModal } from "@/components/credentials";
import { useConfirm, useToast } from "@/components/feedback";
import { Avatar, Badge, Button, Card, DataTable, EmptyState, FilterSelect, FormModal, KV, Modal, PageHeader, Pagination, SearchInput, Toolbar, type FieldDef } from "@/components/ui";
import { api, del, downloadCSV, post, put, useApi, useList } from "@/lib/api";
import { fmtDate } from "@/lib/shared";

/* eslint-disable @typescript-eslint/no-explicit-any */
const EMP = [{ value: "active", label: "Active" }, { value: "on_leave", label: "On leave" }, { value: "resigned", label: "Resigned" }];

function fields(depts: { value: number; label: string }[], editing: boolean): FieldDef[] {
  return [
    { name: "name", label: "Full name", required: true },
    { name: "email", label: "Email", type: "email", required: true },
    { name: "phone", label: "Phone", type: "tel" },
    { name: "departmentId", label: "Department", type: "select", options: depts },
    { name: "qualification", label: "Qualification", placeholder: "PhD Computer Science" },
    { name: "specialization", label: "Specialisation" },
    { name: "experienceYears", label: "Experience (years)", type: "number", min: 0, max: 70 },
    { name: "joinDate", label: "Joining date", type: "date" },
    { name: "employmentStatus", label: "Employment status", type: "select", required: true, options: EMP },
    ...(editing ? [] : ([{ name: "password", label: "Initial password", type: "password", hint: "Blank = auto-generate" }] as FieldDef[])),
  ];
}

export default function TeachersPage() {
  const user = useAuth();
  const toast = useToast();
  const confirm = useConfirm();
  const isAdmin = user.role === "institution_admin";
  const list = useList<any>("/api/teachers", { status: "", departmentId: "" });
  const depts = useApi<any[]>("/api/departments");
  const deptOpts = (depts.data ?? []).map((d) => ({ value: d.id, label: d.name }));
  const [create, setCreate] = useState(false);
  const [edit, setEdit] = useState<any>(null);
  const [view, setView] = useState<number | null>(null);
  const detail = useApi<any>(view ? `/api/teachers/${view}` : null);
  const [creds, setCreds] = useState<{ label: string; value: string }[] | null>(null);

  return (
    <div>
      <PageHeader title="Teachers" description="Faculty profiles, departments and course assignments."
        actions={<>
          <Button variant="secondary" onClick={async () => { const r = await api<any[]>("/api/teachers?limit=100"); downloadCSV("teachers.csv", r.data.map((t) => ({ employeeId: t.employeeCode, name: t.name, email: t.email, department: t.department ?? "", qualification: t.qualification ?? "", experienceYears: t.experienceYears, status: t.employmentStatus }))); }}><Download className="h-4 w-4" /> Export</Button>
          {isAdmin && <Button onClick={() => setCreate(true)}><Plus className="h-4 w-4" /> Add teacher</Button>}
        </>} />
      <Card padded={false}>
        <Toolbar>
          <SearchInput value={list.search} onChange={list.setSearch} placeholder="Search name, ID or email" />
          <FilterSelect value={list.filters.departmentId} onChange={(v) => list.setFilter("departmentId", v)} placeholder="All departments" options={deptOpts} />
          <FilterSelect value={list.filters.status} onChange={(v) => list.setFilter("status", v)} placeholder="All statuses" options={EMP} />
        </Toolbar>
        <DataTable rows={list.rows} loading={list.loading} error={list.error} onRetry={list.reload} rowKey={(r) => r.id}
          empty={<EmptyState title="No teachers found" description={isAdmin ? "Register your first teacher." : undefined} action={isAdmin ? <Button onClick={() => setCreate(true)}>Add teacher</Button> : undefined} />}
          columns={[
            { header: "Teacher", cell: (r) => <button onClick={() => setView(r.id)} className="flex items-center gap-3 text-left"><Avatar name={r.name} /><div><p className="font-medium text-zinc-900 hover:text-brand-700">{r.name}</p><p className="text-xs text-zinc-500">{r.employeeCode}</p></div></button> },
            { header: "Department", cell: (r) => r.department ?? "—", hideOnMobile: true },
            { header: "Qualification", cell: (r) => r.qualification ?? "—", hideOnMobile: true },
            { header: "Experience", cell: (r) => `${r.experienceYears} yrs`, hideOnMobile: true },
            { header: "Courses", cell: (r) => r.courses },
            { header: "Status", cell: (r) => <Badge status={r.employmentStatus}>{r.employmentStatus.replace("_", " ")}</Badge> },
            { header: "", className: "text-right", cell: (r) => (
              <div className="flex justify-end gap-1">
                <Button size="sm" variant="ghost" aria-label="View" onClick={() => setView(r.id)}><Eye className="h-4 w-4" /></Button>
                {isAdmin && <Button size="sm" variant="ghost" aria-label="Edit" onClick={async () => setEdit((await api(`/api/teachers/${r.id}`)).data)}><Pencil className="h-4 w-4" /></Button>}
                {isAdmin && <Button size="sm" variant="ghost" aria-label="Delete" onClick={async () => {
                  if (!(await confirm({ title: "Remove teacher?", message: `${r.name}'s account will be deleted. Their courses will become unassigned.`, confirmLabel: "Remove", danger: true }))) return;
                  try { await del(`/api/teachers/${r.id}`); toast.success("Teacher removed"); list.reload(); } catch (e) { toast.error((e as Error).message); }
                }}><Trash2 className="h-4 w-4 text-red-500" /></Button>}
              </div>) },
          ]} />
        <Pagination meta={list.meta} onPage={list.setPage} />
      </Card>

      <FormModal open={create} onClose={() => setCreate(false)} title="Register teacher" fields={fields(deptOpts, false)} initial={{ employmentStatus: "active", experienceYears: 0 }} submitLabel="Register teacher" size="lg"
        onSubmit={async (v) => {
          const r = await post<any>("/api/teachers", v);
          setCreate(false); list.reload(); toast.success("Teacher registered");
          setCreds([{ label: "Employee ID", value: r.data.credentials.employeeCode }, { label: "Email", value: r.data.credentials.email }, { label: "Password", value: r.data.credentials.password }]);
        }} />
      {edit && <FormModal open onClose={() => setEdit(null)} title={`Edit ${edit.name}`} fields={fields(deptOpts, true)} initial={edit} submitLabel="Save changes" size="lg"
        onSubmit={async (v) => { await put(`/api/teachers/${edit.id}`, v); setEdit(null); list.reload(); toast.success("Teacher updated"); }} />}
      <Modal open={!!view} onClose={() => setView(null)} title={detail.data?.name ?? "Teacher"} description={detail.data?.employeeCode} size="lg">
        {!detail.data ? <p className="text-sm text-zinc-500">Loading…</p> : (
          <div className="space-y-6">
            <dl className="grid grid-cols-2 gap-4 sm:grid-cols-3">
              <KV label="Email" value={detail.data.email} /><KV label="Phone" value={detail.data.phone} /><KV label="Department" value={detail.data.department} />
              <KV label="Qualification" value={detail.data.qualification} /><KV label="Specialisation" value={detail.data.specialization} /><KV label="Experience" value={`${detail.data.experienceYears} years`} />
              <KV label="Joined" value={fmtDate(detail.data.joinDate)} /><KV label="Employment" value={<Badge status={detail.data.employmentStatus}>{detail.data.employmentStatus.replace("_", " ")}</Badge>} />
            </dl>
            <div>
              <h3 className="mb-2 text-sm font-semibold text-zinc-800">Assigned courses</h3>
              {detail.data.courses.length ? (
                <ul className="divide-y divide-zinc-100 rounded-lg border border-zinc-200">
                  {detail.data.courses.map((c: any) => <li key={c.id}><Link href={`/courses/${c.id}`} className="flex items-center justify-between px-4 py-2.5 hover:bg-zinc-50"><span className="text-sm text-zinc-800">{c.code} · {c.name}</span><span className="text-xs text-zinc-500">{c.students} students</span></Link></li>)}
                </ul>
              ) : <p className="text-sm text-zinc-500">No courses assigned yet. Assign this teacher from the Courses page.</p>}
            </div>
          </div>
        )}
      </Modal>
      <CredentialsModal open={!!creds} onClose={() => setCreds(null)} rows={creds ?? []} title="Teacher registered" />
    </div>
  );
}
