"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { useAuth } from "@/components/auth-context";
import { useToast } from "@/components/feedback";
import { Badge, Button, Card, DataTable, EmptyState, ErrorState, FormModal, Skeleton, Stat, Textarea, Input } from "@/components/ui";
import { post, put, useApi } from "@/lib/api";
import { fmtDate, todayISO, timeAgo } from "@/lib/shared";

/* eslint-disable @typescript-eslint/no-explicit-any */
export default function AssignmentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const user = useAuth();
  const toast = useToast();
  const { data: a, loading, error, reload } = useApi<any>(`/api/assignments/${id}`);
  const staff = user.role === "institution_admin" || user.role === "teacher";
  const [grade, setGrade] = useState<any>(null);
  const [content, setContent] = useState("");
  const [fileUrl, setFileUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [formErr, setFormErr] = useState("");

  if (loading) return <Skeleton className="h-80" />;
  if (error || !a) return <Card><ErrorState message={error ?? "Not found"} onRetry={reload} /></Card>;
  const late = todayISO() > a.dueDate;
  const submitted = a.roster.filter((r: any) => r.submissionId).length;
  const graded = a.roster.filter((r: any) => r.status === "graded").length;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setFormErr("");
    if (!content.trim() && !fileUrl.trim()) return setFormErr("Add a written answer or a link to your work");
    setBusy(true);
    try { await post(`/api/assignments/${id}/submissions`, { content, fileUrl }); toast.success(late ? "Submitted (marked late)" : "Assignment submitted"); setContent(""); setFileUrl(""); reload(); } catch (err) { setFormErr((err as Error).message); }
    setBusy(false);
  }

  return (
    <div>
      <Link href="/assignments" className="mb-4 inline-flex items-center gap-1.5 text-sm text-zinc-500 hover:text-zinc-800"><ArrowLeft className="h-4 w-4" /> Back to assignments</Link>
      <div className="mb-6">
        <h1 className="text-xl font-semibold tracking-tight text-zinc-900">{a.title}</h1>
        <p className="mt-1 text-sm text-zinc-500"><Link href={`/courses/${a.courseId}`} className="hover:text-brand-700">{a.courseCode} · {a.course}</Link> · Due {fmtDate(a.dueDate)} · {a.maxMarks} marks</p>
      </div>

      <Card title="Instructions" className="mb-6">
        <p className="whitespace-pre-wrap text-sm text-zinc-700">{a.description || "No additional instructions."}</p>
        {a.resourceUrl && <a href={a.resourceUrl} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-brand-700 hover:underline"><ExternalLink className="h-3.5 w-3.5" /> Open brief / resource</a>}
      </Card>

      {staff && (
        <>
          <div className="mb-6 grid grid-cols-3 gap-4"><Stat label="Enrolled" value={a.roster.length} /><Stat label="Submitted" value={submitted} /><Stat label="Graded" value={graded} /></div>
          <Card padded={false} title="Submissions">
            <DataTable rows={a.roster} rowKey={(r: any) => r.studentId} empty={<EmptyState title="No students enrolled" />}
              columns={[
                { header: "Student", cell: (r: any) => <div><p className="font-medium text-zinc-900">{r.name}</p><p className="text-xs text-zinc-500">{r.studentCode}</p></div> },
                { header: "Status", cell: (r: any) => r.submissionId ? <Badge status={r.status}>{r.status}</Badge> : <Badge tone={late ? "red" : "grey"}>{late ? "Missing" : "Not submitted"}</Badge> },
                { header: "Submitted", cell: (r: any) => r.submittedAt ? timeAgo(r.submittedAt) : "—", hideOnMobile: true },
                { header: "Work", cell: (r: any) => r.submissionId ? <div className="max-w-xs"><p className="line-clamp-2 text-xs text-zinc-600">{r.content}</p>{r.fileUrl && <a href={r.fileUrl} target="_blank" rel="noreferrer" className="text-xs font-medium text-brand-700 hover:underline">Open link</a>}</div> : "—", hideOnMobile: true },
                { header: "Marks", cell: (r: any) => r.marks != null ? `${Number(r.marks)}/${a.maxMarks}` : "—" },
                { header: "", className: "text-right", cell: (r: any) => r.submissionId ? <Button size="sm" variant="secondary" onClick={() => setGrade(r)}>{r.status === "graded" ? "Edit grade" : "Grade"}</Button> : null },
              ]} />
          </Card>
          {grade && (
            <FormModal open onClose={() => setGrade(null)} title={`Grade · ${grade.name}`} description={`Maximum ${a.maxMarks} marks`} submitLabel="Save grade"
              fields={[{ name: "marks", label: "Marks", type: "number", min: 0, max: a.maxMarks, required: true }, { name: "feedback", label: "Feedback to student", type: "textarea" }]} initial={{ marks: grade.marks != null ? Number(grade.marks) : "", feedback: grade.feedback ?? "" }}
              onSubmit={async (v) => { await put(`/api/submissions/${grade.submissionId}`, v); setGrade(null); reload(); toast.success("Grade saved and student notified"); }} />
          )}
        </>
      )}

      {user.role === "student" && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card title={a.mine ? "Your submission" : "Submit your work"}>
            {a.mine && (
              <div className="mb-5 space-y-2 rounded-lg border border-zinc-200 bg-zinc-50 p-4 text-sm">
                <div className="flex items-center gap-2"><Badge status={a.mine.status}>{a.mine.status}</Badge><span className="text-xs text-zinc-500">{timeAgo(a.mine.submittedAt)}</span></div>
                {a.mine.content && <p className="whitespace-pre-wrap text-zinc-700">{a.mine.content}</p>}
                {a.mine.fileUrl && <a href={a.mine.fileUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-medium text-brand-700 hover:underline"><ExternalLink className="h-3.5 w-3.5" /> Submitted link</a>}
              </div>
            )}
            {a.mine?.status === "graded" ? <p className="text-sm text-zinc-500">This submission has been graded and can no longer be changed.</p> : (
              <form onSubmit={submit} noValidate className="space-y-4">
                {late && <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">The due date has passed. Your submission will be marked late.</div>}
                {formErr && <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{formErr}</div>}
                <Textarea label="Written answer" rows={5} value={content} onChange={(e) => setContent(e.target.value)} />
                <Input label="Link to work" type="url" placeholder="https://drive.example.com/…" value={fileUrl} onChange={(e) => setFileUrl(e.target.value)} hint="Share a document, repository or file link" />
                <Button type="submit" loading={busy}>{a.mine ? "Resubmit" : "Submit assignment"}</Button>
              </form>
            )}
          </Card>
          <Card title="Teacher feedback">
            {a.mine?.status === "graded" ? (
              <div><p className="text-3xl font-semibold text-zinc-900">{Number(a.mine.marks)}<span className="text-base font-normal text-zinc-400"> / {a.maxMarks}</span></p><p className="mt-3 whitespace-pre-wrap text-sm text-zinc-700">{a.mine.feedback || "No written feedback."}</p></div>
            ) : <EmptyState title="Awaiting feedback" description="Your teacher's marks and feedback will appear here." />}
          </Card>
        </div>
      )}
      {user.role === "parent" && <Card><p className="text-sm text-zinc-500">Submission details are visible to your child and their teacher. Track results from the Progress reports page.</p></Card>}
    </div>
  );
}
