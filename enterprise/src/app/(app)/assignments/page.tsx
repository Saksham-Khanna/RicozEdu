"use client";

import Link from "next/link";
import { useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { useAuth } from "@/components/auth-context";
import { useConfirm, useToast } from "@/components/feedback";
import { Badge, Button, Card, DataTable, EmptyState, FilterSelect, FormModal, PageHeader, Pagination, Toolbar, type FieldDef } from "@/components/ui";
import { del, post, put, useApi, useList } from "@/lib/api";
import { fmtDate, todayISO } from "@/lib/shared";

/* eslint-disable @typescript-eslint/no-explicit-any */
export default function AssignmentsPage() {
  const user = useAuth();
  const toast = useToast();
  const confirm = useConfirm();
  const staff = user.role === "institution_admin" || user.role === "teacher";
  const isStudent = user.role === "student";
  const list = useList<any>("/api/assignments", { courseId: "" });
  const courses = useApi<any[]>("/api/courses?all=1");
  const [edit, setEdit] = useState<any | "new" | null>(null);
  const courseOpts = (courses.data ?? []).map((c) => ({ value: c.id, label: `${c.code} · ${c.name}` }));
  const fields: FieldDef[] = [
    { name: "courseId", label: "Course", type: "select", required: true, options: courseOpts, full: true },
    { name: "title", label: "Title", required: true, full: true },
    { name: "dueDate", label: "Due date", type: "date", required: true },
    { name: "maxMarks", label: "Maximum marks", type: "number", min: 1, max: 1000, required: true },
    { name: "resourceUrl", label: "Brief / resource link", type: "url", placeholder: "https://…", full: true },
    { name: "description", label: "Instructions", type: "textarea" },
  ];

  return (
    <div>
      <PageHeader title="Assignments" description={staff ? "Create assignments, collect submissions and give feedback." : "Your coursework and submission status."}
        actions={staff && <Button onClick={() => setEdit("new")}><Plus className="h-4 w-4" /> New assignment</Button>} />
      <Card padded={false}>
        <Toolbar><FilterSelect value={list.filters.courseId} onChange={(v) => list.setFilter("courseId", v)} placeholder="All courses" options={courseOpts} /></Toolbar>
        <DataTable rows={list.rows} loading={list.loading} error={list.error} onRetry={list.reload} rowKey={(r) => r.id}
          empty={<EmptyState title="No assignments" description={staff ? "Create the first assignment for a course." : "You have no assignments right now."} action={staff ? <Button onClick={() => setEdit("new")}>New assignment</Button> : undefined} />}
          columns={[
            { header: "Assignment", cell: (r) => <Link href={`/assignments/${r.id}`}><p className="font-medium text-zinc-900 hover:text-brand-700">{r.title}</p><p className="text-xs text-zinc-500">{r.courseCode} · {r.course}</p></Link> },
            { header: "Due", cell: (r) => <span className={r.dueDate < todayISO() ? "text-zinc-500" : "font-medium text-zinc-800"}>{fmtDate(r.dueDate)}</span> },
            { header: "Marks", cell: (r) => r.maxMarks, hideOnMobile: true },
            ...(isStudent
              ? [{ header: "My status", cell: (r: any) => r.mineStatus ? <div className="flex items-center gap-2"><Badge status={r.mineStatus}>{r.mineStatus}</Badge>{r.mineMarks != null && <span className="text-xs text-zinc-600">{Number(r.mineMarks)}/{r.maxMarks}</span>}</div> : <Badge tone={r.dueDate < todayISO() ? "red" : "amber"}>{r.dueDate < todayISO() ? "Missing" : "Pending"}</Badge> }]
              : [{ header: "Submissions", cell: (r: any) => <span>{r.submissions}/{r.enrolled}{r.toGrade > 0 && staff && <span className="ml-2"><Badge tone="amber">{r.toGrade} to grade</Badge></span>}</span> }]),
            ...(staff ? [{ header: "", className: "text-right", cell: (r: any) => (
              <div className="flex justify-end gap-1">
                <Button size="sm" variant="ghost" aria-label="Edit" onClick={() => setEdit(r)}><Pencil className="h-4 w-4" /></Button>
                <Button size="sm" variant="ghost" aria-label="Delete" onClick={async () => {
                  if (!(await confirm({ title: "Delete assignment?", message: `${r.title} and its submissions will be permanently deleted.`, confirmLabel: "Delete", danger: true }))) return;
                  try { await del(`/api/assignments/${r.id}`); toast.success("Assignment deleted"); list.reload(); } catch (e) { toast.error((e as Error).message); }
                }}><Trash2 className="h-4 w-4 text-red-500" /></Button>
              </div>) }] : []),
          ]} />
        <Pagination meta={list.meta} onPage={list.setPage} />
      </Card>
      {edit && (
        <FormModal open onClose={() => setEdit(null)} title={edit === "new" ? "New assignment" : "Edit assignment"} fields={edit === "new" ? fields : fields.filter((f) => f.name !== "courseId")} initial={edit === "new" ? { maxMarks: 100 } : edit} submitLabel="Save assignment"
          onSubmit={async (v) => { if (edit === "new") await post("/api/assignments", v); else await put(`/api/assignments/${edit.id}`, v); setEdit(null); list.reload(); toast.success("Assignment saved"); }} />
      )}
    </div>
  );
}
