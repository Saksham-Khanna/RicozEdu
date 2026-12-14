import { useState } from "react";
import { Link } from "react-router-dom";
import { Plus } from "lucide-react";
import { useAuth } from "@/context/auth-context";
import { useToast } from "@/components/feedback";
import { Button, Card, DataTable, EmptyState, FormModal, PageHeader, Pagination, SearchInput, Toolbar } from "@/components/ui";
import { post, useApi, useList } from "@/services/api";
import { fmtDate } from "@/utils/shared";

function assignmentFields(courses) {
  return [
    { name: "courseId", label: "Course", type: "select", options: courses, required: true },
    { name: "title", label: "Assignment Title", required: true },
    { name: "dueDate", label: "Due Date", type: "date", required: true },
    { name: "maxMarks", label: "Max Marks", type: "number", min: 1, required: true },
    { name: "resourceUrl", label: "Resource URL (optional)", type: "url" },
    { name: "description", label: "Description", type: "textarea", full: true },
  ];
}

export default function AssignmentsPage() {
  const user = useAuth();
  const toast = useToast();
  const isAdmin = user.role === "institution_admin" || user.role === "teacher";
  const list = useList("/api/assignments");
  const courses = useApi(isAdmin ? "/api/courses?all=1" : null);
  const [create, setCreate] = useState(false);

  const courseOpts = (courses.data ?? []).map((c) => ({ value: c.id, label: `${c.code} · ${c.name}` }));

  return (
    <div>
      <PageHeader
        title="Assignments"
        description="Distribute exercises and track student submissions."
        actions={isAdmin && <Button onClick={() => setCreate(true)}><Plus className="h-4 w-4" /> Add assignment</Button>}
      />
      <Card padded={false}>
        <Toolbar>
          <SearchInput value={list.search} onChange={list.setSearch} placeholder="Search title" />
        </Toolbar>
        <DataTable
          rows={list.rows}
          loading={list.loading}
          error={list.error}
          onRetry={list.reload}
          rowKey={(r) => r.id}
          empty={<EmptyState title="No assignments found" />}
          columns={[
            { header: "Assignment", cell: (r) => <Link to={`/assignments/${r.id}`}><p className="font-medium text-zinc-900 hover:text-brand-700">{r.title}</p><p className="text-xs text-zinc-500">{r.code} · {r.course}</p></Link> },
            { header: "Due Date", cell: (r) => fmtDate(r.due_date) },
            { header: "Max Marks", cell: (r) => r.max_marks },
          ]}
        />
        <Pagination meta={list.meta} onPage={list.setPage} />
      </Card>

      <FormModal open={create} onClose={() => setCreate(false)} title="Create assignment" fields={assignmentFields(courseOpts)} initial={{ maxMarks: 100 }} submitLabel="Create" size="lg"
        onSubmit={async (v) => { await post("/api/assignments", v); setCreate(false); list.reload(); toast.success("Assignment created"); }} />
    </div>
  );
}
