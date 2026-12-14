"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { ArrowLeft, ExternalLink, Pencil, Plus, Trash2, UserPlus } from "lucide-react";
import { useAuth } from "@/components/auth-context";
import { useConfirm, useToast } from "@/components/feedback";
import { Avatar, Badge, Button, Card, DataTable, EmptyState, ErrorState, FormModal, KV, Modal, ProgressBar, Skeleton, Stat, Tabs, pctTone, type FieldDef } from "@/components/ui";
import { del, post, put, useApi } from "@/lib/api";
import { fmtDate } from "@/lib/shared";

/* eslint-disable @typescript-eslint/no-explicit-any */
const subjectFields: FieldDef[] = [
  { name: "name", label: "Subject / module name", required: true, full: true },
  { name: "code", label: "Code" },
  { name: "hours", label: "Hours", type: "number", min: 0, max: 500 },
  { name: "orderNo", label: "Order", type: "number", min: 1, max: 500 },
  { name: "description", label: "Description", type: "textarea" },
];

function EnrolModal({ courseId, enrolled, onClose, onDone }: { courseId: number; enrolled: Set<number>; onClose: () => void; onDone: () => void }) {
  const toast = useToast();
  const { data, loading } = useApi<any[]>("/api/students?limit=100&status=active");
  const [sel, setSel] = useState<number[]>([]);
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  const rows = (data ?? []).filter((s) => !enrolled.has(s.id) && (s.name + s.studentCode).toLowerCase().includes(q.toLowerCase()));
  return (
    <Modal open onClose={onClose} title="Enrol students" description="Select active students to add to this course.">
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filter by name or ID" aria-label="Filter students" className="mb-3 w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100" />
      <div className="max-h-72 overflow-y-auto rounded-lg border border-zinc-200">
        {loading ? <p className="p-4 text-sm text-zinc-500">Loading…</p> : rows.length === 0 ? <EmptyState title="No students available" description="All active students are already enrolled." /> : rows.map((s) => (
          <label key={s.id} className="flex cursor-pointer items-center gap-3 border-b border-zinc-100 px-4 py-2.5 last:border-0 hover:bg-zinc-50">
            <input type="checkbox" className="h-4 w-4 accent-brand-700" checked={sel.includes(s.id)} onChange={(e) => setSel((x) => (e.target.checked ? [...x, s.id] : x.filter((i) => i !== s.id)))} />
            <span className="text-sm text-zinc-800">{s.name}</span><span className="text-xs text-zinc-500">{s.studentCode}</span>
          </label>
        ))}
      </div>
      <div className="mt-5 flex justify-end gap-2">
        <Button variant="secondary" onClick={onClose}>Cancel</Button>
        <Button disabled={!sel.length} loading={busy} onClick={async () => {
          setBusy(true);
          try { await post(`/api/courses/${courseId}/enrolments`, { studentIds: sel }); toast.success(`${sel.length} student(s) enrolled`); onDone(); } catch (e) { toast.error((e as Error).message); setBusy(false); }
        }}>Enrol {sel.length || ""}</Button>
      </div>
    </Modal>
  );
}

function LearningTab({ courseId, canEdit }: { courseId: number; canEdit: boolean }) {
  const a = useApi<any[]>(`/api/assignments?courseId=${courseId}&limit=5`);
  const e = useApi<any[]>(`/api/exams?courseId=${courseId}&limit=5`);
  const m = useApi<any[]>(`/api/materials?courseId=${courseId}&limit=5`);
  const section = (title: string, q: any, href: string, render: (r: any) => React.ReactNode) => (
    <Card title={title} action={<Link href={href} className="text-xs font-medium text-brand-700 hover:underline">{canEdit ? "Manage" : "View all"}</Link>}>
      {q.loading ? <Skeleton className="h-20" /> : (q.data ?? []).length ? <ul className="divide-y divide-zinc-100">{q.data.map((r: any) => <li key={r.id} className="py-2 first:pt-0 last:pb-0">{render(r)}</li>)}</ul> : <p className="text-sm text-zinc-500">Nothing yet.</p>}
    </Card>
  );
  return (
    <div className="grid gap-6 lg:grid-cols-3">
      {section("Assignments", a, "/assignments", (r) => <Link href={`/assignments/${r.id}`} className="block"><p className="text-sm font-medium text-zinc-800">{r.title}</p><p className="text-xs text-zinc-500">Due {fmtDate(r.dueDate)}</p></Link>)}
      {section("Examinations", e, "/exams", (r) => <Link href={`/exams/${r.id}`} className="block"><p className="text-sm font-medium text-zinc-800">{r.title}</p><p className="text-xs text-zinc-500">{fmtDate(r.examDate)} · <span className="capitalize">{r.status}</span></p></Link>)}
      {section("Learning materials", m, "/materials", (r) => <a href={r.url} target="_blank" rel="noreferrer" className="flex items-center justify-between"><span className="text-sm font-medium text-zinc-800">{r.title}</span><ExternalLink className="h-3.5 w-3.5 text-zinc-400" /></a>)}
    </div>
  );
}

export default function CourseDetailPage() {
  const { id } = useParams<{ id: string }>();
  const user = useAuth();
  const toast = useToast();
  const confirm = useConfirm();
  const { data: c, loading, error, reload } = useApi<any>(`/api/courses/${id}`);
  const [tab, setTab] = useState("overview");
  const [subj, setSubj] = useState<any | "new" | null>(null);
  const [enrol, setEnrol] = useState(false);

  if (loading) return <Skeleton className="h-80" />;
  if (error || !c) return <Card><ErrorState message={error ?? "Not found"} onRetry={reload} /></Card>;

  const isAdmin = user.role === "institution_admin";
  const staff = isAdmin || user.role === "teacher";
  const done = c.subjects.filter((s: any) => s.progress === "completed").length;
  const progress = c.subjects.length ? Math.round((done / c.subjects.length) * 100) : 0;
  const nextProgress = { pending: "in_progress", in_progress: "completed", completed: "pending" } as Record<string, string>;

  return (
    <div>
      <Link href="/courses" className="mb-4 inline-flex items-center gap-1.5 text-sm text-zinc-500 hover:text-zinc-800"><ArrowLeft className="h-4 w-4" /> Back to courses</Link>
      <div className="mb-6">
        <div className="flex flex-wrap items-center gap-3"><h1 className="text-xl font-semibold tracking-tight text-zinc-900">{c.name}</h1><Badge status={c.status}>{c.status}</Badge></div>
        <p className="mt-1 text-sm text-zinc-500">{c.code} · {c.department ?? "No department"} · {c.session ?? "No session"}</p>
      </div>
      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Teacher" value={<span className="text-base">{c.teacher ?? "Unassigned"}</span>} />
        <Stat label="Curriculum covered" value={`${progress}%`} sub={`${done} of ${c.subjects.length} modules`} />
        <Stat label="Assignments" value={c.counts.assignments} />
        <Stat label="Examinations" value={c.counts.exams} />
      </div>

      <Tabs value={tab} onChange={setTab} tabs={[{ value: "overview", label: "Overview" }, { value: "curriculum", label: "Curriculum", count: c.subjects.length }, ...(staff ? [{ value: "students", label: "Students", count: c.roster.length }] : []), { value: "learning", label: "Learning" }]} />

      {tab === "overview" && (
        <Card title="Course details">
          <dl className="grid grid-cols-2 gap-5 sm:grid-cols-3">
            <KV label="Credits" value={c.credits} /><KV label="Capacity" value={c.capacity} /><KV label="Room" value={c.room} />
            <KV label="Class days" value={c.scheduleDays} /><KV label="Time" value={c.startTime ? `${c.startTime} – ${c.endTime}` : null} />
            <div className="col-span-2 sm:col-span-3"><KV label="Description" value={c.description} /></div>
          </dl>
          <div className="mt-6"><p className="mb-1.5 text-xs text-zinc-500">Course progress</p><ProgressBar value={progress} /></div>
        </Card>
      )}

      {tab === "curriculum" && (
        <Card padded={false} title="Subjects & modules" action={staff && <Button size="sm" onClick={() => setSubj("new")}><Plus className="h-3.5 w-3.5" /> Add subject</Button>}>
          <DataTable rows={c.subjects} rowKey={(r: any) => r.id} empty={<EmptyState title="No curriculum yet" description="Add subjects and modules to track course progress." />}
            columns={[
              { header: "#", cell: (r: any) => r.orderNo, className: "w-12" },
              { header: "Subject", cell: (r: any) => <div><p className="font-medium text-zinc-900">{r.name}</p><p className="text-xs text-zinc-500">{r.code ?? ""} {r.description ?? ""}</p></div> },
              { header: "Hours", cell: (r: any) => r.hours, hideOnMobile: true },
              { header: "Progress", cell: (r: any) => staff ? (
                <button title="Click to change status" onClick={async () => { try { await put(`/api/subjects/${r.id}`, { progress: nextProgress[r.progress] }); reload(); } catch (e) { toast.error((e as Error).message); } }}><Badge status={r.progress}>{r.progress.replace("_", " ")}</Badge></button>
              ) : <Badge status={r.progress}>{r.progress.replace("_", " ")}</Badge> },
              ...(staff ? [{ header: "", className: "text-right", cell: (r: any) => (
                <div className="flex justify-end gap-1">
                  <Button size="sm" variant="ghost" aria-label="Edit" onClick={() => setSubj(r)}><Pencil className="h-4 w-4" /></Button>
                  <Button size="sm" variant="ghost" aria-label="Delete" onClick={async () => {
                    if (!(await confirm({ title: "Delete subject?", message: r.name, confirmLabel: "Delete", danger: true }))) return;
                    try { await del(`/api/subjects/${r.id}`); reload(); toast.success("Subject deleted"); } catch (e) { toast.error((e as Error).message); }
                  }}><Trash2 className="h-4 w-4 text-red-500" /></Button>
                </div>) }] : []),
            ]} />
        </Card>
      )}

      {tab === "students" && staff && (
        <Card padded={false} title="Enrolled students" action={isAdmin && <Button size="sm" onClick={() => setEnrol(true)}><UserPlus className="h-3.5 w-3.5" /> Enrol students</Button>}>
          <DataTable rows={c.roster} rowKey={(r: any) => r.studentId} empty={<EmptyState title="No students enrolled" />}
            columns={[
              { header: "Student", cell: (r: any) => <Link href={`/students/${r.studentId}`} className="flex items-center gap-3"><Avatar name={r.name} /><div><p className="font-medium text-zinc-900 hover:text-brand-700">{r.name}</p><p className="text-xs text-zinc-500">{r.studentCode}</p></div></Link> },
              { header: "Attendance", cell: (r: any) => r.attendancePct == null ? "—" : <Badge tone={pctTone(r.attendancePct)}>{r.attendancePct}%</Badge> },
              { header: "Status", cell: (r: any) => <Badge status={r.status}>{r.status}</Badge> },
              ...(isAdmin ? [{ header: "", className: "text-right", cell: (r: any) => <Button size="sm" variant="ghost" aria-label="Remove" onClick={async () => {
                if (!(await confirm({ title: "Remove from course?", message: `${r.name} will be unenrolled.`, confirmLabel: "Remove", danger: true }))) return;
                try { await del(`/api/courses/${c.id}/enrolments?studentId=${r.studentId}`); reload(); toast.success("Student removed"); } catch (e) { toast.error((e as Error).message); }
              }}><Trash2 className="h-4 w-4 text-red-500" /></Button> }] : []),
            ]} />
        </Card>
      )}

      {tab === "learning" && <LearningTab courseId={c.id} canEdit={staff} />}

      {subj && <FormModal open onClose={() => setSubj(null)} title={subj === "new" ? "Add subject" : "Edit subject"} fields={subjectFields} initial={subj === "new" ? { hours: 10 } : subj} submitLabel="Save"
        onSubmit={async (v) => { if (subj === "new") await post(`/api/courses/${c.id}/subjects`, v); else await put(`/api/subjects/${subj.id}`, v); setSubj(null); reload(); toast.success("Subject saved"); }} />}
      {enrol && <EnrolModal courseId={c.id} enrolled={new Set(c.roster.map((r: any) => r.studentId))} onClose={() => setEnrol(false)} onDone={() => { setEnrol(false); reload(); }} />}
    </div>
  );
}
