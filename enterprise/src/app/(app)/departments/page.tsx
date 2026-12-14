"use client";

import { useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { useConfirm, useToast } from "@/components/feedback";
import { Button, Card, DataTable, EmptyState, FormModal, PageHeader, type FieldDef } from "@/components/ui";
import { del, post, put, useApi } from "@/lib/api";

/* eslint-disable @typescript-eslint/no-explicit-any */
const fields: FieldDef[] = [
  { name: "name", label: "Department name", required: true },
  { name: "code", label: "Code", required: true, placeholder: "CS", hint: "Short unique code" },
  { name: "headName", label: "Head of department", full: true },
  { name: "description", label: "Description", type: "textarea" },
];

export default function DepartmentsPage() {
  const toast = useToast();
  const confirm = useConfirm();
  const { data, loading, error, reload } = useApi<any[]>("/api/departments");
  const [edit, setEdit] = useState<any | "new" | null>(null);

  return (
    <div>
      <PageHeader title="Departments" description="Organise courses, teachers and students into academic departments." actions={<Button onClick={() => setEdit("new")}><Plus className="h-4 w-4" /> New department</Button>} />
      <Card padded={false}>
        <DataTable
          rows={data ?? []}
          loading={loading}
          error={error}
          onRetry={reload}
          rowKey={(r) => r.id}
          empty={<EmptyState title="No departments yet" description="Create your first department to organise courses and staff." action={<Button onClick={() => setEdit("new")}>New department</Button>} />}
          columns={[
            { header: "Department", cell: (r) => <div><p className="font-medium text-zinc-900">{r.name}</p><p className="text-xs text-zinc-500">{r.code}{r.headName ? ` · ${r.headName}` : ""}</p></div> },
            { header: "Courses", cell: (r) => r.courses },
            { header: "Teachers", cell: (r) => r.teachers },
            { header: "Students", cell: (r) => r.students },
            {
              header: "",
              className: "text-right",
              cell: (r) => (
                <div className="flex justify-end gap-1">
                  <Button size="sm" variant="ghost" aria-label="Edit" onClick={() => setEdit(r)}><Pencil className="h-4 w-4" /></Button>
                  <Button size="sm" variant="ghost" aria-label="Delete" onClick={async () => {
                    if (!(await confirm({ title: "Delete department?", message: `${r.name} will be removed. Courses, teachers and students keep their records but lose this department.`, confirmLabel: "Delete", danger: true }))) return;
                    try { await del(`/api/departments/${r.id}`); toast.success("Department deleted"); reload(); } catch (e) { toast.error((e as Error).message); }
                  }}><Trash2 className="h-4 w-4 text-red-500" /></Button>
                </div>
              ),
            },
          ]}
        />
      </Card>
      {edit && (
        <FormModal open onClose={() => setEdit(null)} title={edit === "new" ? "New department" : "Edit department"} fields={fields} initial={edit === "new" ? {} : edit}
          onSubmit={async (v) => {
            if (edit === "new") await post("/api/departments", v); else await put(`/api/departments/${edit.id}`, v);
            setEdit(null); reload(); toast.success("Department saved");
          }} />
      )}
    </div>
  );
}
