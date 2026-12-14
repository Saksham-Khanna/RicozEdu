import { useState } from "react";
import { useParams } from "react-router-dom";
import { useAuth } from "@/context/auth-context";
import { useToast } from "@/components/feedback";
import { Card, PageHeader, Badge, Button, DataTable, EmptyState, ErrorState, Input, Textarea, Skeleton, Modal } from "@/components/ui";
import { api, post, put, useApi } from "@/services/api";
import { fmtDate } from "@/utils/shared";

export default function AssignmentDetailPage() {
  const { id } = useParams();
  const user = useAuth();
  const toast = useToast();
  const isStudent = user.role === "student";
  const isAdmin = user.role === "institution_admin" || user.role === "teacher";
  const { data: a, loading, error, reload } = useApi(`/api/assignments/${id}`);

  const [submitModal, setSubmitModal] = useState(false);
  const [content, setContent] = useState("");
  const [fileUrl, setFileUrl] = useState("");

  const [gradeModal, setGradeModal] = useState(null);
  const [marks, setMarks] = useState("");
  const [feedback, setFeedback] = useState("");

  if (loading) return <Skeleton className="h-96" />;
  if (error || !a) return <ErrorState message={error ?? "Assignment not found"} onRetry={reload} />;

  return (
    <div>
      <PageHeader
        title={a.title}
        description={`${a.courseId?.code} · ${a.courseId?.name} · Due: ${fmtDate(a.dueDate)} · Max Marks: ${a.maxMarks}`}
        actions={
          isStudent && (
            <Button onClick={() => setSubmitModal(true)}>Submit work</Button>
          )
        }
      />
      <div className="space-y-6">
        <Card title="Description">
          <p className="text-sm text-zinc-700 whitespace-pre-line">{a.description || "No description provided."}</p>
          {a.resourceUrl && (
            <div className="mt-4">
              <a href={a.resourceUrl} target="_blank" rel="noreferrer" className="text-sm font-medium text-brand-700 hover:underline">
                View attachment / Resource URL →
              </a>
            </div>
          )}
        </Card>

        {isAdmin && (
          <Card title="Submissions" padded={false}>
            <DataTable
              rows={a.submissions ?? []}
              rowKey={(r) => r.id}
              empty={<EmptyState title="No submissions yet" />}
              columns={[
                { header: "Student", cell: (r) => <div><p className="font-medium text-zinc-900">{r.name}</p><p className="text-xs text-zinc-500">{r.student_code}</p></div> },
                { header: "Status", cell: (r) => <Badge status={r.status}>{r.status}</Badge> },
                { header: "Marks", cell: (r) => r.marks != null ? `${r.marks}/${a.maxMarks}` : "—" },
                { header: "Submitted", cell: (r) => fmtDate(r.submitted_at) },
                {
                  header: "",
                  className: "text-right",
                  cell: (r) => (
                    <Button size="sm" variant="secondary" onClick={() => { setGradeModal(r); setMarks(r.marks ?? ""); setFeedback(r.feedback ?? ""); }}>
                      {r.status === "graded" ? "Edit grade" : "Grade"}
                    </Button>
                  ),
                },
              ]}
            />
          </Card>
        )}
      </div>

      <Modal open={submitModal} onClose={() => setSubmitModal(false)} title="Submit Assignment">
        <div className="space-y-4">
          <Textarea label="Content / Answer" value={content} onChange={(e) => setContent(e.target.value)} placeholder="Type your answer or explanation here..." />
          <Input label="File URL (optional)" value={fileUrl} onChange={(e) => setFileUrl(e.target.value)} placeholder="https://example.com/my-work.pdf" />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setSubmitModal(false)}>Cancel</Button>
            <Button onClick={async () => {
              try {
                await post(`/api/assignments/${id}/submissions`, { content, fileUrl });
                setSubmitModal(false); reload(); toast.success("Assignment submitted successfully");
              } catch (e) { toast.error(e.message); }
            }}>Submit</Button>
          </div>
        </div>
      </Modal>

      {gradeModal && (
        <Modal open onClose={() => setGradeModal(null)} title={`Grade submission · ${gradeModal.name}`}>
          <div className="space-y-4">
            <div className="rounded-lg bg-zinc-50 p-3 text-sm text-zinc-700">
              <p className="font-medium">Student Content:</p>
              <p className="mt-1">{gradeModal.content || "No text content."}</p>
              {gradeModal.file_url && <a href={gradeModal.file_url} target="_blank" rel="noreferrer" className="mt-2 block text-brand-700 underline">View attached file</a>}
            </div>
            <Input label={`Marks (out of ${a.maxMarks})`} type="number" value={marks} onChange={(e) => setMarks(e.target.value)} />
            <Textarea label="Feedback" value={feedback} onChange={(e) => setFeedback(e.target.value)} />
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setGradeModal(null)}>Cancel</Button>
              <Button onClick={async () => {
                try {
                  await put(`/api/submissions/${gradeModal.id}`, { marks, feedback });
                  setGradeModal(null); reload(); toast.success("Grade saved");
                } catch (e) { toast.error(e.message); }
              }}>Save grade</Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
