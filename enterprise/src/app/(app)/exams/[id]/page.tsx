"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowLeft, Download, Eye, EyeOff } from "lucide-react";
import { useAuth } from "@/components/auth-context";
import { useConfirm, useToast } from "@/components/feedback";
import { Badge, Button, Card, DataTable, EmptyState, ErrorState, Skeleton, Stat } from "@/components/ui";
import { downloadCSV, post, useApi } from "@/lib/api";
import { fmtDate, gradeFor } from "@/lib/shared";

/* eslint-disable @typescript-eslint/no-explicit-any */
export default function ExamDetailPage() {
  const { id } = useParams<{ id: string }>();
  const user = useAuth();
  const toast = useToast();
  const confirm = useConfirm();
  const { data: e, loading, error, reload } = useApi<any>(`/api/exams/${id}`);
  const staff = user.role === "institution_admin" || user.role === "teacher";
  const [marks, setMarks] = useState<Record<number, string>>({});
  const [remarks, setRemarks] = useState<Record<number, string>>({});
  const [errs, setErrs] = useState<Record<number, string>>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!e) return;
    setMarks(Object.fromEntries(e.roster.map((r: any) => [r.studentId, r.marks === null ? "" : String(r.marks)])));
    setRemarks(Object.fromEntries(e.roster.map((r: any) => [r.studentId, r.remarks ?? ""])));
  }, [e]);

  if (loading) return <Skeleton className="h-80" />;
  if (error || !e) return <Card><ErrorState message={error ?? "Not found"} onRetry={reload} /></Card>;

  const entered = e.roster.filter((r: any) => r.marks !== null);
  const vals = entered.map((r: any) => r.marks as number);
  const avg = vals.length ? Math.round((vals.reduce((a: number, b: number) => a + b, 0) / vals.length / e.totalMarks) * 100) : null;
  const passRate = vals.length ? Math.round((vals.filter((v: number) => (v / e.totalMarks) * 100 >= e.passPct).length / vals.length) * 100) : null;

  async function save() {
    const bad: Record<number, string> = {};
    const entries = e.roster
      .filter((r: any) => marks[r.studentId] !== "" && marks[r.studentId] !== undefined)
      .map((r: any) => {
        const n = Number(marks[r.studentId]);
        if (Number.isNaN(n) || n < 0 || n > e.totalMarks) bad[r.studentId] = `0–${e.totalMarks}`;
        return { studentId: r.studentId, marks: n, remarks: remarks[r.studentId] || null };
      });
    setErrs(bad);
    if (Object.keys(bad).length) return toast.error("Some marks are outside the valid range");
    if (!entries.length) return toast.error("Enter at least one mark");
    setSaving(true);
    try { await post(`/api/exams/${id}/results`, { entries }); toast.success("Marks saved and grades calculated"); reload(); } catch (err) { toast.error((err as Error).message); }
    setSaving(false);
  }

  async function publish(publishIt: boolean) {
    if (!(await confirm({ title: publishIt ? "Publish results?" : "Unpublish results?", message: publishIt ? "Students and their parents will be notified and can view their results." : "Results will be hidden from students and parents.", confirmLabel: publishIt ? "Publish" : "Unpublish" }))) return;
    try { await post(`/api/exams/${id}/publish`, { publish: publishIt }); toast.success(publishIt ? "Results published" : "Results unpublished"); reload(); } catch (err) { toast.error((err as Error).message); }
  }

  return (
    <div>
      <Link href="/exams" className="mb-4 inline-flex items-center gap-1.5 text-sm text-zinc-500 hover:text-zinc-800"><ArrowLeft className="h-4 w-4" /> Back to examinations</Link>
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-3"><h1 className="text-xl font-semibold tracking-tight text-zinc-900">{e.title}</h1><Badge status={e.status}>{e.status}</Badge><Badge status={e.type}>{e.type}</Badge></div>
          <p className="mt-1 text-sm text-zinc-500"><Link href={`/courses/${e.courseId}`} className="hover:text-brand-700">{e.courseCode} · {e.course}</Link> · {fmtDate(e.examDate)} · {e.totalMarks} marks</p>
          {e.description && <p className="mt-2 max-w-2xl text-sm text-zinc-600">{e.description}</p>}
        </div>
        <div className="flex flex-wrap gap-2">
          {(staff ? entered.length > 0 : e.roster.length > 0) && (
            <Button variant="secondary" onClick={() => downloadCSV(`${e.courseCode}-${e.title.replace(/\s+/g, "-")}-results.csv`, e.roster.filter((r: any) => r.marks !== null).map((r: any) => ({ studentId: r.studentCode, name: r.name, marks: r.marks, total: e.totalMarks, percentage: Math.round((r.marks / e.totalMarks) * 100), grade: r.grade ?? "" })))}><Download className="h-4 w-4" /> Download report</Button>
          )}
          {staff && e.status !== "published" && entered.length > 0 && <Button onClick={() => publish(true)}><Eye className="h-4 w-4" /> Publish results</Button>}
          {staff && e.status === "published" && <Button variant="secondary" onClick={() => publish(false)}><EyeOff className="h-4 w-4" /> Unpublish</Button>}
        </div>
      </div>

      {staff && (
        <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
          <Stat label="Students" value={e.roster.length} /><Stat label="Marks entered" value={`${entered.length}/${e.roster.length}`} />
          <Stat label="Class average" value={avg == null ? "—" : `${avg}%`} /><Stat label="Pass rate" value={passRate == null ? "—" : `${passRate}%`} sub={`Pass mark ${e.passPct}%`} />
        </div>
      )}

      <Card padded={false} title={staff ? "Marks entry" : "Results"} action={staff && <Button size="sm" loading={saving} onClick={save}>Save marks</Button>}>
        {!staff && e.status !== "published" ? <EmptyState title="Results not published yet" description="You will be notified when results are available." /> : (
          <DataTable rows={e.roster} rowKey={(r: any) => r.studentId} empty={<EmptyState title="No students enrolled in this course" />}
            columns={[
              { header: "Student", cell: (r: any) => <div><p className="font-medium text-zinc-900">{r.name}</p><p className="text-xs text-zinc-500">{r.studentCode}</p></div> },
              { header: `Marks / ${e.totalMarks}`, cell: (r: any) => staff ? (
                <div><input type="number" min={0} max={e.totalMarks} step="0.5" aria-label={`Marks for ${r.name}`} value={marks[r.studentId] ?? ""} onChange={(ev) => setMarks((m) => ({ ...m, [r.studentId]: ev.target.value }))} className={`w-24 rounded-lg border px-2.5 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-100 ${errs[r.studentId] ? "border-red-300" : "border-zinc-200 focus:border-brand-500"}`} />{errs[r.studentId] && <p className="mt-0.5 text-xs text-red-600">{errs[r.studentId]}</p>}</div>
              ) : r.marks },
              { header: "%", cell: (r: any) => { const v = staff ? marks[r.studentId] : r.marks; return v === "" || v == null ? "—" : `${Math.round((Number(v) / e.totalMarks) * 100)}%`; }, hideOnMobile: true },
              { header: "Grade", cell: (r: any) => { const v = staff ? marks[r.studentId] : r.marks; return v === "" || v == null ? "—" : <Badge status={gradeFor(Number(v), e.totalMarks)}>{gradeFor(Number(v), e.totalMarks)}</Badge>; } },
              ...(staff ? [{ header: "Remarks", cell: (r: any) => <input aria-label={`Remarks for ${r.name}`} value={remarks[r.studentId] ?? ""} onChange={(ev) => setRemarks((m) => ({ ...m, [r.studentId]: ev.target.value }))} placeholder="Optional" className="w-full min-w-32 rounded-lg border border-zinc-200 px-2.5 py-1.5 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100" />, hideOnMobile: true }] : []),
            ]} />
        )}
      </Card>
    </div>
  );
}
