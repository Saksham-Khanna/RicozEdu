"use client";

import Link from "next/link";
import { useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { useAuth } from "@/components/auth-context";
import { useConfirm, useToast } from "@/components/feedback";
import { Badge, Button, Card, DataTable, EmptyState, FilterSelect, FormModal, PageHeader, Pagination, Toolbar, type FieldDef } from "@/components/ui";
import { del, post, put, useApi, useList } from "@/lib/api";
import { fmtDate } from "@/lib/shared";

/* eslint-disable @typescript-eslint/no-explicit-any */
const TYPES = ["quiz", "midterm", "final", "practical"].map((v) => ({ value: v, label: v[0].toUpperCase() + v.slice(1) }));

export default function ExamsPage() {
  const user = useAuth();
  const toast = useToast();
  const confirm = useConfirm();
  const staff = user.role === "institution_admin" || user.role === "teacher";
  const list = useList<any>("/api/exams", { courseId: "", status: "" });
  const courses = useApi<any[]>("/api/courses?all=1");
  const [edit, setEdit] = useState<any | "new" | null>(null);
  const courseOpts = (courses.data ?? []).map((c) => ({ value: c.id, label: `${c.code} · ${c.name}` }));
  const fields: FieldDef[] = [
    { name: "courseId", label: "Course", type: "select", required: true, options: courseOpts, full: true },
    { name: "title", label: "Title", required: true, full: true },
    { name: "type", label: "Type", type: "select", required: true, options: TYPES },
    { name: "examDate", label: "Date", type: "date", required: true },
    { name: "totalMarks", label: "Total marks", type: "number", min: 1, max: 1000, required: true },
    { name: "description", label: "Description / syllabus", type: "textarea" },
  ];

  return (
    <div>
      <PageHeader title={staff ? "Examinations" : "Exams & results"} description="Schedule examinations, enter marks and publish results."
        actions={staff && <Button onClick={() => setEdit("new")}><Plus className="h-4 w-4" /> New examination</Button>} />
      <Card padded={false}>
        <Toolbar>
          <FilterSelect value={list.filters.courseId} onChange={(v) => list.setFilter("courseId", v)} placeholder="All courses" options={courseOpts} />
          <FilterSelect value={list.filters.status} onChange={(v) => list.setFilter("status", v)} placeholder="All statuses" options={[{ value: "scheduled", label: "Scheduled" }, { value: "graded", label: "Graded" }, { value: "published", label: "Published" }]} />
        </Toolbar>
        <DataTable rows={list.rows} loading={list.loading} error={list.error} onRetry={list.reload} rowKey={(r) => r.id}
          empty={<EmptyState title="No examinations" description={staff ? "Create an examination for one of your courses." : "Nothing scheduled yet."} action={staff ? <Button onClick={() => setEdit("new")}>New examination</Button> : undefined} />}
          columns={[
            { header: "Examination", cell: (r) => <Link href={`/exams/${r.id}`}><p className="font-medium text-zinc-900 hover:text-brand-700">{r.title}</p><p className="text-xs text-zinc-500">{r.courseCode} · {r.course}</p></Link> },
            { header: "Type", cell: (r) => <Badge status={r.type}>{r.type}</Badge>, hideOnMobile: true },
            { header: "Date", cell: (r) => fmtDate(r.examDate) },
            { header: "Marks", cell: (r) => r.totalMarks, hideOnMobile: true },
            ...(staff ? [{ header: "Marks entered", cell: (r: any) => r.graded, hideOnMobile: true }] : []),
            { header: "Status", cell: (r) => <Badge status={r.status}>{r.status}</Badge> },
            ...(staff ? [{ header: "", className: "text-right", cell: (r: any) => (
              <div className="flex justify-end gap-1">
                <Button size="sm" variant="ghost" aria-label="Edit" onClick={() => setEdit(r)}><Pencil className="h-4 w-4" /></Button>
                <Button size="sm" variant="ghost" aria-label="Delete" onClick={async () => {
                  if (!(await confirm({ title: "Delete examination?", message: `${r.title} and all of its results will be permanently deleted.`, confirmLabel: "Delete", danger: true }))) return;
                  try { await del(`/api/exams/${r.id}`); toast.success("Examination deleted"); list.reload(); } catch (e) { toast.error((e as Error).message); }
                }}><Trash2 className="h-4 w-4 text-red-500" /></Button>
              </div>) }] : []),
          ]} />
        <Pagination meta={list.meta} onPage={list.setPage} />
      </Card>
      {edit && (
        <FormModal open onClose={() => setEdit(null)} title={edit === "new" ? "New examination" : "Edit examination"} fields={edit === "new" ? fields : fields.filter((f) => f.name !== "courseId")} initial={edit === "new" ? { type: "midterm", totalMarks: 100 } : edit} submitLabel="Save examination"
          onSubmit={async (v) => {
            if (edit === "new") await post("/api/exams", v); else await put(`/api/exams/${edit.id}`, v);
            setEdit(null); list.reload(); toast.success("Examination saved");
          }} />
      )}
    </div>
  );
}
