import { useState } from "react";
import { useParams } from "react-router-dom";
import { useAuth } from "@/context/auth-context";
import { useToast } from "@/components/feedback";
import { Card, PageHeader, Badge, Button, DataTable, EmptyState, ErrorState, Input, Skeleton } from "@/components/ui";
import { api, post, useApi } from "@/services/api";
import { fmtDate } from "@/utils/shared";

export default function ExamDetailPage() {
  const { id } = useParams();
  const user = useAuth();
  const toast = useToast();
  const isAdmin = user.role === "institution_admin" || user.role === "teacher";
  const { data: exam, loading, error, reload } = useApi(`/api/exams/${id}`);
  const [marks, setMarks] = useState({});
  const [busy, setBusy] = useState(false);

  if (loading) return <Skeleton className="h-96" />;
  if (error || !exam) return <ErrorState message={error ?? "Exam not found"} onRetry={reload} />;

  async function saveMarks() {
    setBusy(true);
    try {
      const payload = Object.entries(marks).map(([studentId, m]) => ({ studentId, marks: Number(m.marks), remarks: m.remarks }));
      await post(`/api/exams/${id}/results`, { results: payload });
      reload();
      toast.success("Marks saved");
    } catch (e) {
      toast.error(e.message);
    }
    setBusy(false);
  }

  async function publish() {
    try {
      await post(`/api/exams/${id}/publish`);
      reload();
      toast.success("Results published");
    } catch (e) {
      toast.error(e.message);
    }
  }

  return (
    <div>
      <PageHeader
        title={exam.title}
        description={`${exam.courseId?.code} · ${exam.courseId?.name} · Date: ${fmtDate(exam.examDate)}`}
        actions={
          <div className="flex items-center gap-2">
            <Badge status={exam.status}>{exam.status}</Badge>
            {isAdmin && exam.status !== "published" && <Button onClick={publish} variant="secondary">Publish results</Button>}
          </div>
        }
      />
      <Card title="Results & Grading" action={isAdmin && <Button onClick={saveMarks} loading={busy}>Save marks</Button>} padded={false}>
        <DataTable
          rows={exam.results ?? []}
          rowKey={(r) => r.id}
          empty={<EmptyState title="No students or results recorded" />}
          columns={[
            { header: "Student", cell: (r) => <div><p className="font-medium text-zinc-900">{r.name}</p><p className="text-xs text-zinc-500">{r.student_code}</p></div> },
            {
              header: `Marks (out of ${exam.totalMarks})`,
              cell: (r) =>
                isAdmin && exam.status !== "published" ? (
                  <Input
                    type="number"
                    max={exam.totalMarks}
                    min={0}
                    defaultValue={r.marks}
                    onChange={(e) => setMarks((m) => ({ ...m, [r.student_id]: { marks: e.target.value, remarks: r.remarks } }))}
                    className="w-24"
                  />
                ) : (
                  <span>{r.marks ?? "—"}</span>
                ),
            },
            { header: "Grade", cell: (r) => (r.grade ? <Badge status={r.grade}>{r.grade}</Badge> : "—") },
            { header: "Remarks", cell: (r) => r.remarks ?? "—" },
          ]}
        />
      </Card>
    </div>
  );
}
