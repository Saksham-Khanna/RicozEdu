import { useState } from "react";
import { Link } from "react-router-dom";
import { Plus } from "lucide-react";
import { useAuth } from "@/context/auth-context";
import { useToast } from "@/components/feedback";
import { Badge, Button, Card, DataTable, EmptyState, FormModal, PageHeader, Pagination, SearchInput, Toolbar } from "@/components/ui";
import { post, useApi, useList } from "@/services/api";
import { fmtDate } from "@/utils/shared";

const TYPES = [
  { value: "quiz", label: "Quiz" },
  { value: "midterm", label: "Midterm" },
  { value: "final", label: "Final" },
  { value: "practical", label: "Practical" },
];

function examFields(courses) {
  return [
    { name: "courseId", label: "Course", type: "select", options: courses, required: true },
    { name: "title", label: "Exam Title", required: true },
    { name: "type", label: "Type", type: "select", options: TYPES, required: true },
    { name: "examDate", label: "Exam Date", type: "date", required: true },
    { name: "totalMarks", label: "Total Marks", type: "number", min: 1, required: true },
    { name: "description", label: "Description", type: "textarea", full: true },
  ];
}

export default function ExamsPage() {
  const user = useAuth();
  const toast = useToast();
  const isAdmin = user.role === "institution_admin" || user.role === "teacher";
  const list = useList("/api/exams");
  const courses = useApi(isAdmin ? "/api/courses?all=1" : null);
  const [create, setCreate] = useState(false);

  const courseOpts = (courses.data ?? []).map((c) => ({ value: c.id, label: `${c.code} · ${c.name}` }));

  return (
    <div>
      <PageHeader
        title="Examinations"
        description="Schedule assessments, record marks and publish results."
        actions={isAdmin && <Button onClick={() => setCreate(true)}><Plus className="h-4 w-4" /> Schedule exam</Button>}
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
          empty={<EmptyState title="No examinations scheduled" />}
          columns={[
            { header: "Examination", cell: (r) => <Link to={`/exams/${r.id}`}><p className="font-medium text-zinc-900 hover:text-brand-700">{r.title}</p><p className="text-xs text-zinc-500">{r.code} · {r.course}</p></Link> },
            { header: "Type", cell: (r) => <Badge status={r.type}>{r.type}</Badge> },
            { header: "Date", cell: (r) => fmtDate(r.exam_date) },
            { header: "Total Marks", cell: (r) => r.total_marks },
            { header: "Status", cell: (r) => <Badge status={r.status}>{r.status}</Badge> },
          ]}
        />
        <Pagination meta={list.meta} onPage={list.setPage} />
      </Card>

      <FormModal open={create} onClose={() => setCreate(false)} title="Schedule Examination" fields={examFields(courseOpts)} initial={{ type: "midterm", totalMarks: 100 }} submitLabel="Schedule" size="lg"
        onSubmit={async (v) => { await post("/api/exams", v); setCreate(false); list.reload(); toast.success("Exam scheduled"); }} />
    </div>
  );
}
