import { useState } from "react";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { useAuth } from "@/context/auth-context";
import { useConfirm, useToast } from "@/components/feedback";
import { Button, Card, DataTable, EmptyState, FormModal, PageHeader } from "@/components/ui";
import { api, del, post, put, useApi } from "@/services/api";

const fields = [
  { name: "name", label: "Department Name", required: true },
  { name: "code", label: "Department Code (e.g. CS)", required: true },
  { name: "headName", label: "Head of Department" },
  { name: "description", label: "Description", type: "textarea", full: true },
];

export default function DepartmentsPage() {
  const user = useAuth();
  const toast = useToast();
  const confirm = useConfirm();
  const isAdmin = user.role === "institution_admin";
  const { data: depts, loading, error, reload } = useApi("/api/departments");
  const [create, setCreate] = useState(false);
  const [edit, setEdit] = useState(null);

  return (
    <div>
      <PageHeader
        title="Departments"
        description="Organize academic departments and programs."
        actions={isAdmin && <Button onClick={() => setCreate(true)}><Plus className="h-4 w-4" /> Add department</Button>}
      />
      <Card padded={false}>
        <DataTable
          rows={depts ?? []}
          loading={loading}
          error={error}
          onRetry={reload}
          rowKey={(r) => r.id}
          empty={<EmptyState title="No departments found" />}
          columns={[
            { header: "Department", cell: (r) => <div><p className="font-medium text-zinc-900">{r.name}</p><p className="text-xs text-zinc-500">{r.code}</p></div> },
            { header: "Head", cell: (r) => r.head_name ?? "—" },
            { header: "Description", cell: (r) => r.description ?? "—", hideOnMobile: true },
            ...(isAdmin ? [{
              header: "",
              className: "text-right",
              cell: (r) => (
                <div className="flex justify-end gap-1">
                  <Button size="sm" variant="ghost" onClick={() => setEdit(r)}><Pencil className="h-4 w-4" /></Button>
                  <Button size="sm" variant="ghost" onClick={async () => {
                    if (!(await confirm({ title: "Delete department?", message: `Are you sure you want to delete ${r.name}?`, confirmLabel: "Delete", danger: true }))) return;
                    try { await del(`/api/departments/${r.id}`); toast.success("Department deleted"); reload(); } catch (e) { toast.error(e.message); }
                  }}><Trash2 className="h-4 w-4 text-red-500" /></Button>
                </div>
              ),
            }] : []),
          ]}
        />
      </Card>

      <FormModal open={create} onClose={() => setCreate(false)} title="Add department" fields={fields} submitLabel="Add department"
        onSubmit={async (v) => { await post("/api/departments", v); setCreate(false); reload(); toast.success("Department created"); }} />
      {edit && (
        <FormModal open onClose={() => setEdit(null)} title="Edit department" fields={fields} initial={edit} submitLabel="Save changes"
          onSubmit={async (v) => { await put(`/api/departments/${edit.id}`, v); setEdit(null); reload(); toast.success("Department updated"); }} />
      )}
    </div>
  );
}
