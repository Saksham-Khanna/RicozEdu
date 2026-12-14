"use client";

import Link from "next/link";
import { useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { useAuth } from "@/components/auth-context";
import { useConfirm, useToast } from "@/components/feedback";
import { Badge, Button, Card, DataTable, EmptyState, FilterSelect, FormModal, PageHeader, Pagination, ProgressBar, SearchInput, Toolbar, type FieldDef } from "@/components/ui";
import { del, post, put, useApi, useList } from "@/lib/api";

/* eslint-disable @typescript-eslint/no-explicit-any */
function courseFields(depts: any[], teachers: any[], sessions: any[]): FieldDef[] {
  return [
    { name: "code", label: "Course code", required: true, placeholder: "CS101" },
    { name: "name", label: "Course name", required: true },
    { name: "departmentId", label: "Department", type: "select", options: depts.map((d) => ({ value: d.id, label: d.name })) },
    { name: "teacherId", label: "Assigned teacher", type: "select", options: teachers.map((t) => ({ value: t.id, label: t.name })) },
    { name: "sessionId", label: "Academic session", type: "select", options: sessions.map((s) => ({ value: s.id, label: s.name })) },
    { name: "status", label: "Status", type: "select", required: true, options: [{ value: "active", label: "Active" }, { value: "draft", label: "Draft" }, { value: "archived", label: "Archived" }] },
    { name: "credits", label: "Credits", type: "number", min: 0, max: 30 },
    { name: "capacity", label: "Capacity", type: "number", min: 1, max: 5000 },
    { name: "scheduleDays", label: "Class days", placeholder: "Mon,Wed,Fri", hint: "Comma separated: Mon,Tue,…" },
    { name: "room", label: "Room" },
    { name: "startTime", label: "Start time", type: "time" },
    { name: "endTime", label: "End time", type: "time" },
    { name: "description", label: "Description", type: "textarea" },
  ];
}

export default function CoursesPage() {
  const user = useAuth();
  const toast = useToast();
  const confirm = useConfirm();
  const isAdmin = user.role === "institution_admin";
  const list = useList<any>("/api/courses", { status: "", departmentId: "" });
  const depts = useApi<any[]>(isAdmin || user.role === "teacher" ? "/api/departments" : null);
  const teachers = useApi<any[]>(isAdmin ? "/api/teachers?limit=100" : null);
  const sessions = useApi<any[]>(isAdmin ? "/api/sessions" : null);
  const [edit, setEdit] = useState<any | "new" | null>(null);
  const fields = courseFields(depts.data ?? [], teachers.data ?? [], sessions.data ?? []);
  const title = user.role === "teacher" ? "My courses" : user.role === "student" ? "My courses" : "Courses";

  return (
    <div>
      <PageHeader title={title} description="Curriculum, schedules, teachers and enrolments." actions={isAdmin && <Button onClick={() => setEdit("new")}><Plus className="h-4 w-4" /> New course</Button>} />
      <Card padded={false}>
        <Toolbar>
          <SearchInput value={list.search} onChange={list.setSearch} placeholder="Search name or code" />
          {depts.data && <FilterSelect value={list.filters.departmentId} onChange={(v) => list.setFilter("departmentId", v)} placeholder="All departments" options={depts.data.map((d) => ({ value: d.id, label: d.name }))} />}
          <FilterSelect value={list.filters.status} onChange={(v) => list.setFilter("status", v)} placeholder="All statuses" options={[{ value: "active", label: "Active" }, { value: "draft", label: "Draft" }, { value: "archived", label: "Archived" }]} />
        </Toolbar>
        <DataTable rows={list.rows} loading={list.loading} error={list.error} onRetry={list.reload} rowKey={(r) => r.id}
          empty={<EmptyState title="No courses found" description={isAdmin ? "Create a course to start building your curriculum." : "No courses are available for you yet."} action={isAdmin ? <Button onClick={() => setEdit("new")}>New course</Button> : undefined} />}
          columns={[
            { header: "Course", cell: (r) => <Link href={`/courses/${r.id}`}><p className="font-medium text-zinc-900 hover:text-brand-700">{r.name}</p><p className="text-xs text-zinc-500">{r.code}{r.department ? ` · ${r.department}` : ""}</p></Link> },
            { header: "Teacher", cell: (r) => r.teacher ?? <span className="text-zinc-400">Unassigned</span>, hideOnMobile: true },
            { header: "Schedule", cell: (r) => <span className="text-xs text-zinc-600">{r.scheduleDays ?? "—"}{r.startTime ? <><br />{r.startTime}–{r.endTime}</> : null}</span>, hideOnMobile: true },
            { header: "Students", cell: (r) => `${r.students}/${r.capacity}` },
            { header: "Progress", cell: (r) => <div className="w-24"><p className="mb-1 text-xs text-zinc-500">{r.progress}%</p><ProgressBar value={r.progress} /></div>, hideOnMobile: true },
            { header: "Status", cell: (r) => <Badge status={r.status}>{r.status}</Badge> },
            ...(isAdmin ? [{ header: "", className: "text-right", cell: (r: any) => (
              <div className="flex justify-end gap-1">
                <Button size="sm" variant="ghost" aria-label="Edit" onClick={() => setEdit(r)}><Pencil className="h-4 w-4" /></Button>
                <Button size="sm" variant="ghost" aria-label="Delete" onClick={async () => {
                  if (!(await confirm({ title: "Delete course?", message: `${r.code} and all of its subjects, attendance, exams and assignments will be permanently deleted.`, confirmLabel: "Delete", danger: true }))) return;
                  try { await del(`/api/courses/${r.id}`); toast.success("Course deleted"); list.reload(); } catch (e) { toast.error((e as Error).message); }
                }}><Trash2 className="h-4 w-4 text-red-500" /></Button>
              </div>) }] : []),
          ]} />
        <Pagination meta={list.meta} onPage={list.setPage} />
      </Card>
      {edit && (
        <FormModal open onClose={() => setEdit(null)} title={edit === "new" ? "New course" : `Edit ${edit.code}`} fields={fields} initial={edit === "new" ? { status: "active", credits: 3, capacity: 60 } : edit} submitLabel="Save course" size="lg"
          onSubmit={async (v) => {
            if (edit === "new") await post("/api/courses", v); else await put(`/api/courses/${edit.id}`, v);
            setEdit(null); list.reload(); toast.success("Course saved");
          }} />
      )}
    </div>
  );
}
