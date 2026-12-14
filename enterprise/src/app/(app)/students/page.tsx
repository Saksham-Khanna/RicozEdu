"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { Download, Pencil, Plus, Trash2, Upload } from "lucide-react";
import { useAuth } from "@/components/auth-context";
import { CredentialsModal } from "@/components/credentials";
import { useConfirm, useToast } from "@/components/feedback";
import { Avatar, Badge, Button, Card, DataTable, EmptyState, FilterSelect, FormModal, Modal, PageHeader, Pagination, SearchInput, Toolbar, pctTone, type FieldDef } from "@/components/ui";
import { api, del, downloadCSV, parseCSV, post, put, useApi, useList } from "@/lib/api";

/* eslint-disable @typescript-eslint/no-explicit-any */
const STATUS = ["active", "inactive", "graduated", "suspended"].map((v) => ({ value: v, label: v[0].toUpperCase() + v.slice(1) }));

function studentFields(depts: { value: number; label: string }[], editing: boolean): FieldDef[] {
  return [
    { name: "name", label: "Full name", required: true },
    { name: "email", label: "Email", type: "email", required: true },
    { name: "phone", label: "Phone", type: "tel" },
    { name: "departmentId", label: "Department", type: "select", options: depts },
    { name: "dateOfBirth", label: "Date of birth", type: "date" },
    { name: "gender", label: "Gender", type: "select", options: [{ value: "female", label: "Female" }, { value: "male", label: "Male" }, { value: "other", label: "Other" }] },
    { name: "admissionDate", label: "Admission date", type: "date" },
    { name: "status", label: "Status", type: "select", required: true, options: STATUS },
    { name: "address", label: "Address", full: true },
    { name: "guardianName", label: "Guardian name" },
    { name: "guardianPhone", label: "Guardian phone", type: "tel" },
    { name: "guardianEmail", label: "Guardian email", type: "email" },
    ...(editing
      ? []
      : ([
          { name: "password", label: "Initial password", type: "password", hint: "Blank = auto-generate" },
          { name: "createParentAccount", label: "Create / link a parent account using the guardian email", type: "checkbox", full: true },
        ] as FieldDef[])),
  ];
}

const TEMPLATE = [{ name: "Jane Doe", email: "jane.doe@example.com", phone: "+1 555 0100", gender: "female", dateOfBirth: "2006-04-12", department: "CS", guardianName: "John Doe", guardianPhone: "+1 555 0101", guardianEmail: "john.doe@example.com" }];

function ImportModal({ open, onClose, onDone }: { open: boolean; onClose: () => void; onDone: () => void }) {
  const toast = useToast();
  const ref = useRef<HTMLInputElement>(null);
  const [rows, setRows] = useState<Record<string, string>[]>([]);
  const [fileName, setFileName] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<any>(null);

  async function run() {
    setBusy(true);
    try {
      const payload = rows.map((r) => ({ name: r.name, email: r.email, phone: r.phone, gender: r.gender, dateOfBirth: r.dateofbirth, department: r.department, guardianName: r.guardianname, guardianPhone: r.guardianphone, guardianEmail: r.guardianemail }));
      const res = await post<any>("/api/students/import", { rows: payload });
      setResult(res.data);
      onDone();
      toast.success(`${res.data.created.length} students imported`);
    } catch (e) { toast.error((e as Error).message); }
    setBusy(false);
  }
  const close = () => { setRows([]); setResult(null); setFileName(""); onClose(); };

  return (
    <Modal open={open} onClose={close} title="Bulk student import" description="Upload a CSV file. Required columns: name, email." size="lg">
      {result ? (
        <div className="space-y-4">
          <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">{result.created.length} imported · {result.errors.length} skipped</div>
          {result.created.length > 0 && <Button variant="secondary" onClick={() => downloadCSV("imported-students.csv", result.created)}><Download className="h-4 w-4" /> Download credentials (CSV)</Button>}
          {result.errors.length > 0 && (
            <div className="max-h-48 overflow-y-auto rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
              {result.errors.map((e: any) => <p key={e.row}>Row {e.row}{e.email ? ` (${e.email})` : ""}: {e.message}</p>)}
            </div>
          )}
          <div className="flex justify-end"><Button onClick={close}>Close</Button></div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="rounded-lg border border-dashed border-zinc-300 p-6 text-center">
            <input ref={ref} type="file" accept=".csv,text/csv" hidden onChange={async (e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              const parsed = parseCSV(await f.text());
              setRows(parsed); setFileName(f.name);
              if (!parsed.length) toast.error("No rows found in that file");
            }} />
            <Upload className="mx-auto h-6 w-6 text-zinc-400" />
            <p className="mt-2 text-sm text-zinc-600">{fileName ? `${fileName} — ${rows.length} rows` : "Choose a CSV file to import"}</p>
            <div className="mt-3 flex justify-center gap-2">
              <Button variant="secondary" onClick={() => ref.current?.click()}>Select file</Button>
              <Button variant="ghost" onClick={() => downloadCSV("students-template.csv", TEMPLATE)}><Download className="h-4 w-4" /> Template</Button>
            </div>
          </div>
          {rows.length > 0 && (
            <div className="max-h-48 overflow-auto rounded-lg border border-zinc-200 text-xs">
              <table className="w-full"><thead className="bg-zinc-50 text-zinc-500"><tr><th className="px-3 py-2 text-left">Name</th><th className="px-3 py-2 text-left">Email</th><th className="px-3 py-2 text-left">Department</th></tr></thead>
                <tbody>{rows.slice(0, 20).map((r, i) => <tr key={i} className="border-t border-zinc-100"><td className="px-3 py-1.5">{r.name}</td><td className="px-3 py-1.5">{r.email}</td><td className="px-3 py-1.5">{r.department}</td></tr>)}</tbody></table>
            </div>
          )}
          <div className="flex justify-end gap-2"><Button variant="secondary" onClick={close}>Cancel</Button><Button disabled={!rows.length} loading={busy} onClick={run}>Import {rows.length || ""} students</Button></div>
        </div>
      )}
    </Modal>
  );
}

export default function StudentsPage() {
  const user = useAuth();
  const toast = useToast();
  const confirm = useConfirm();
  const isAdmin = user.role === "institution_admin";
  const staff = isAdmin || user.role === "teacher";
  const list = useList<any>("/api/students", { status: "", departmentId: "", courseId: "" });
  const depts = useApi<any[]>(staff ? "/api/departments" : null);
  const courses = useApi<any[]>(staff ? "/api/courses?all=1" : null);
  const deptOpts = (depts.data ?? []).map((d) => ({ value: d.id, label: d.name }));
  const [create, setCreate] = useState(false);
  const [edit, setEdit] = useState<any>(null);
  const [imp, setImp] = useState(false);
  const [creds, setCreds] = useState<{ label: string; value: string }[] | null>(null);

  const title = user.role === "parent" ? "Linked students" : user.role === "teacher" ? "My students" : "Students";

  async function exportAll() {
    const r = await api<any[]>("/api/students?limit=100" + (list.search ? `&search=${encodeURIComponent(list.search)}` : ""));
    downloadCSV("students.csv", r.data.map((s) => ({ studentId: s.studentCode, name: s.name, email: s.email, department: s.department ?? "", status: s.status, courses: s.courses, attendancePct: s.attendancePct ?? "" })));
  }

  return (
    <div>
      <PageHeader
        title={title}
        description={isAdmin ? "Register, enrol and manage the students of your institution." : "Profiles, attendance and progress."}
        actions={<>
          {staff && <Button variant="secondary" onClick={exportAll}><Download className="h-4 w-4" /> Export</Button>}
          {isAdmin && <Button variant="secondary" onClick={() => setImp(true)}><Upload className="h-4 w-4" /> Bulk import</Button>}
          {isAdmin && <Button onClick={() => setCreate(true)}><Plus className="h-4 w-4" /> Add student</Button>}
        </>}
      />
      <Card padded={false}>
        <Toolbar>
          <SearchInput value={list.search} onChange={list.setSearch} placeholder="Search name, ID or email" />
          {staff && <FilterSelect value={list.filters.departmentId} onChange={(v) => list.setFilter("departmentId", v)} placeholder="All departments" options={deptOpts} />}
          {staff && <FilterSelect value={list.filters.courseId} onChange={(v) => list.setFilter("courseId", v)} placeholder="All courses" options={(courses.data ?? []).map((c) => ({ value: c.id, label: c.code }))} />}
          <FilterSelect value={list.filters.status} onChange={(v) => list.setFilter("status", v)} placeholder="All statuses" options={STATUS} />
        </Toolbar>
        <DataTable
          rows={list.rows}
          loading={list.loading}
          error={list.error}
          onRetry={list.reload}
          rowKey={(r) => r.id}
          empty={<EmptyState title="No students found" description={isAdmin ? "Add a student or import a CSV to get started." : "No students match your filters."} action={isAdmin ? <Button onClick={() => setCreate(true)}>Add student</Button> : undefined} />}
          columns={[
            { header: "Student", cell: (r) => <Link href={`/students/${r.id}`} className="flex items-center gap-3"><Avatar name={r.name} /><div><p className="font-medium text-zinc-900 hover:text-brand-700">{r.name}</p><p className="text-xs text-zinc-500">{r.studentCode}</p></div></Link> },
            { header: "Department", cell: (r) => r.department ?? "—", hideOnMobile: true },
            { header: "Courses", cell: (r) => r.courses, hideOnMobile: true },
            { header: "Attendance", cell: (r) => (r.attendancePct == null ? <span className="text-zinc-400">—</span> : <Badge tone={pctTone(r.attendancePct)}>{r.attendancePct}%</Badge>) },
            { header: "Status", cell: (r) => <Badge status={r.status}>{r.status}</Badge> },
            ...(isAdmin ? [{
              header: "",
              className: "text-right",
              cell: (r: any) => (
                <div className="flex justify-end gap-1">
                  <Button size="sm" variant="ghost" aria-label="Edit" onClick={async () => setEdit((await api(`/api/students/${r.id}`)).data)}><Pencil className="h-4 w-4" /></Button>
                  <Button size="sm" variant="ghost" aria-label="Delete" onClick={async () => {
                    if (!(await confirm({ title: "Remove student?", message: `${r.name} and all of their attendance, results and submissions will be permanently deleted.`, confirmLabel: "Remove", danger: true }))) return;
                    try { await del(`/api/students/${r.id}`); toast.success("Student removed"); list.reload(); } catch (e) { toast.error((e as Error).message); }
                  }}><Trash2 className="h-4 w-4 text-red-500" /></Button>
                </div>
              ),
            }] : []),
          ]}
        />
        <Pagination meta={list.meta} onPage={list.setPage} />
      </Card>

      <FormModal open={create} onClose={() => setCreate(false)} title="Register student" description="A unique student ID is generated automatically." fields={studentFields(deptOpts, false)} initial={{ status: "active" }} submitLabel="Register student" size="lg"
        onSubmit={async (v) => {
          const r = await post<any>("/api/students", v);
          setCreate(false); list.reload(); toast.success("Student registered");
          const rows = [{ label: "Student ID", value: r.data.credentials.studentCode }, { label: "Email", value: r.data.credentials.email }, { label: "Password", value: r.data.credentials.password }];
          if (r.data.parent?.password) rows.push({ label: "Parent email", value: r.data.parent.email }, { label: "Parent password", value: r.data.parent.password });
          setCreds(rows);
        }} />
      {edit && (
        <FormModal open onClose={() => setEdit(null)} title={`Edit ${edit.name}`} fields={studentFields(deptOpts, true)} initial={edit} submitLabel="Save changes" size="lg"
          onSubmit={async (v) => { await put(`/api/students/${edit.id}`, v); setEdit(null); list.reload(); toast.success("Student updated"); }} />
      )}
      <ImportModal open={imp} onClose={() => setImp(false)} onDone={list.reload} />
      <CredentialsModal open={!!creds} onClose={() => setCreds(null)} rows={creds ?? []} title="Student registered" />
    </div>
  );
}
