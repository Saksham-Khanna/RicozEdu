import { useState } from "react";
import { Plus, Pencil } from "lucide-react";
import { useAuth } from "@/context/auth-context";
import { useToast } from "@/components/feedback";
import { Avatar, Badge, Button, Card, DataTable, EmptyState, FilterSelect, FormModal, PageHeader, Pagination, SearchInput, Toolbar } from "@/components/ui";
import { api, post, put, useApi, useList } from "@/services/api";

const STATUS = [
  { value: "active", label: "Active" },
  { value: "on_leave", label: "On Leave" },
  { value: "resigned", label: "Resigned" },
];

function teacherFields(depts, editing) {
  return [
    { name: "name", label: "Full name", required: true },
    { name: "email", label: "Email", type: "email", required: true },
    { name: "employeeCode", label: "Employee code", required: true },
    { name: "departmentId", label: "Department", type: "select", options: depts },
    { name: "qualification", label: "Qualification" },
    { name: "specialization", label: "Specialization" },
    { name: "experienceYears", label: "Experience (years)", type: "number", min: 0 },
    { name: "employmentStatus", label: "Status", type: "select", required: true, options: STATUS },
    ...(editing ? [] : [{ name: "password", label: "Initial password", type: "password", hint: "Blank = Password@123" }]),
  ];
}

export default function TeachersPage() {
  const user = useAuth();
  const toast = useToast();
  const isAdmin = user.role === "institution_admin";
  const list = useList("/api/teachers", { status: "", departmentId: "" });
  const depts = useApi("/api/departments");
  const deptOpts = (depts.data ?? []).map((d) => ({ value: d.id, label: d.name }));
  const [create, setCreate] = useState(false);
  const [edit, setEdit] = useState(null);

  return (
    <div>
      <PageHeader
        title="Teachers"
        description="Manage faculty members and teaching staff."
        actions={isAdmin && <Button onClick={() => setCreate(true)}><Plus className="h-4 w-4" /> Add teacher</Button>}
      />
      <Card padded={false}>
        <Toolbar>
          <SearchInput value={list.search} onChange={list.setSearch} placeholder="Search name, ID or specialization" />
          <FilterSelect value={list.filters.departmentId} onChange={(v) => list.setFilter("departmentId", v)} placeholder="All departments" options={deptOpts} />
        </Toolbar>
        <DataTable
          rows={list.rows}
          loading={list.loading}
          error={list.error}
          onRetry={list.reload}
          rowKey={(r) => r.id}
          empty={<EmptyState title="No teachers found" />}
          columns={[
            { header: "Teacher", cell: (r) => <div className="flex items-center gap-3"><Avatar name={r.name} /><div><p className="font-medium text-zinc-900">{r.name}</p><p className="text-xs text-zinc-500">{r.employee_code}</p></div></div> },
            { header: "Department", cell: (r) => r.department ?? "—", hideOnMobile: true },
            { header: "Specialization", cell: (r) => r.specialization ?? "—", hideOnMobile: true },
            { header: "Experience", cell: (r) => `${r.experience_years} yrs`, hideOnMobile: true },
            { header: "Status", cell: (r) => <Badge status={r.employment_status}>{r.employment_status}</Badge> },
            ...(isAdmin ? [{
              header: "",
              className: "text-right",
              cell: (r) => (
                <Button size="sm" variant="ghost" onClick={async () => setEdit((await api(`/api/teachers/${r.id}`)).data)}>
                  <Pencil className="h-4 w-4" />
                </Button>
              ),
            }] : []),
          ]}
        />
        <Pagination meta={list.meta} onPage={list.setPage} />
      </Card>

      <FormModal open={create} onClose={() => setCreate(false)} title="Add teacher" fields={teacherFields(deptOpts, false)} initial={{ employmentStatus: "active" }} submitLabel="Add teacher" size="lg"
        onSubmit={async (v) => {
          await post("/api/teachers", { ...v, password: v.password || "Password@123" });
          setCreate(false); list.reload(); toast.success("Teacher added");
        }} />
      {edit && (
        <FormModal open onClose={() => setEdit(null)} title={`Edit ${edit.name}`} fields={teacherFields(deptOpts, true)} initial={edit} submitLabel="Save changes" size="lg"
          onSubmit={async (v) => { await put(`/api/teachers/${edit.id}`, v); setEdit(null); list.reload(); toast.success("Teacher updated"); }} />
      )}
    </div>
  );
}
