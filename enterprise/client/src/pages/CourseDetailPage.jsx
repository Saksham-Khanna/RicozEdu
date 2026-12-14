import { useState } from "react";
import { useParams, Link } from "react-router-dom";
import { Plus, CheckCircle, Clock } from "lucide-react";
import { useAuth } from "@/context/auth-context";
import { useToast } from "@/components/feedback";
import { Card, PageHeader, Badge, Button, DataTable, EmptyState, ErrorState, FormModal, Skeleton, Tabs } from "@/components/ui";
import { api, post, put, useApi } from "@/services/api";

export default function CourseDetailPage() {
  const { id } = useParams();
  const user = useAuth();
  const toast = useToast();
  const isAdmin = user.role === "institution_admin";
  const { data: c, loading, error, reload } = useApi(`/api/courses/${id}`);
  const studentsApi = useApi(isAdmin ? "/api/students?limit=100" : null);

  const [tab, setTab] = useState("syllabus");
  const [addSub, setAddSub] = useState(false);
  const [enrolModal, setEnrolModal] = useState(false);
  const [selStudent, setSelStudent] = useState("");

  if (loading) return <Skeleton className="h-96" />;
  if (error || !c) return <ErrorState message={error ?? "Course not found"} onRetry={reload} />;

  return (
    <div>
      <PageHeader
        title={`${c.code} · ${c.name}`}
        description={`${c.departmentId?.name ?? ""} · Teacher: ${c.teacherId?.userId?.name ?? "Unassigned"}`}
        actions={<Badge status={c.status}>{c.status}</Badge>}
      />
      <Tabs
        tabs={[
          { value: "syllabus", label: "Syllabus & Modules", count: c.subjects?.length },
          { value: "enrolments", label: "Enrolled Students", count: c.enrolments?.length },
        ]}
        value={tab}
        onChange={setTab}
      />

      {tab === "syllabus" && (
        <Card title="Course Modules" action={isAdmin && <Button size="sm" onClick={() => setAddSub(true)}><Plus className="h-3.5 w-3.5" /> Add module</Button>} padded={false}>
          <DataTable
            rows={c.subjects ?? []}
            rowKey={(r) => r._id}
            empty={<EmptyState title="No modules added yet" />}
            columns={[
              { header: "#", cell: (r) => r.orderNo },
              { header: "Module Name", cell: (r) => <div><p className="font-medium text-zinc-900">{r.name}</p><p className="text-xs text-zinc-500">{r.description}</p></div> },
              { header: "Hours", cell: (r) => `${r.hours}h` },
              {
                header: "Progress",
                cell: (r) => (
                  <button
                    disabled={user.role !== "institution_admin" && user.role !== "teacher"}
                    onClick={async () => {
                      const next = r.progress === "completed" ? "pending" : r.progress === "in_progress" ? "completed" : "in_progress";
                      await put(`/api/subjects/${r._id}`, { progress: next });
                      reload();
                    }}
                  >
                    <Badge status={r.progress}>{r.progress.replace("_", " ")}</Badge>
                  </button>
                ),
              },
            ]}
          />
        </Card>
      )}

      {tab === "enrolments" && (
        <Card title="Enrolled Students" action={isAdmin && <Button size="sm" onClick={() => setEnrolModal(true)}><Plus className="h-3.5 w-3.5" /> Enrol student</Button>} padded={false}>
          <DataTable
            rows={c.enrolments ?? []}
            rowKey={(r) => r.id}
            empty={<EmptyState title="No students enrolled" />}
            columns={[
              { header: "Student", cell: (r) => <div><p className="font-medium text-zinc-900">{r.name}</p><p className="text-xs text-zinc-500">{r.student_code}</p></div> },
              { header: "Email", cell: (r) => r.email },
              { header: "Status", cell: (r) => <Badge status={r.status}>{r.status}</Badge> },
            ]}
          />
        </Card>
      )}

      <FormModal open={addSub} onClose={() => setAddSub(false)} title="Add course module" fields={[{ name: "name", label: "Module Name", required: true }, { name: "hours", label: "Estimated Hours", type: "number", min: 1 }, { name: "description", label: "Description", type: "textarea", full: true }]} submitLabel="Add module"
        onSubmit={async (v) => { await post(`/api/courses/${id}/subjects`, v); setAddSub(false); reload(); toast.success("Module added"); }} />

      {enrolModal && (
        <FormModal open onClose={() => setEnrolModal(false)} title="Enrol student" fields={[{ name: "studentId", label: "Select Student", type: "select", options: (studentsApi.data ?? []).map((s) => ({ value: s.id, label: `${s.name} (${s.student_code})` })), required: true }]} submitLabel="Enrol"
          onSubmit={async (v) => { await post(`/api/courses/${id}/enrolments`, v); setEnrolModal(false); reload(); toast.success("Student enrolled"); }} />
      )}
    </div>
  );
}
