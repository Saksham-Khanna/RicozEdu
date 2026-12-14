"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Check, Download } from "lucide-react";
import { useAuth } from "@/components/auth-context";
import { useToast } from "@/components/feedback";
import { TrendChart } from "@/components/charts";
import { Badge, Button, Card, DataTable, EmptyState, FilterSelect, Input, PageHeader, Pagination, Skeleton, Stat, Tabs, Toolbar, cx, pctTone } from "@/components/ui";
import { api, downloadCSV, post, useApi } from "@/lib/api";
import { fmtDate, todayISO } from "@/lib/shared";

/* eslint-disable @typescript-eslint/no-explicit-any */
type St = "present" | "late" | "absent";

function MarkSheet({ courses }: { courses: any[] }) {
  const toast = useToast();
  const [courseId, setCourseId] = useState("");
  const [date, setDate] = useState(todayISO());
  const [rows, setRows] = useState<any[]>([]);
  const [marks, setMarks] = useState<Record<number, St>>({});
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => {
    if (!courseId || !date) return;
    let alive = true;
    setLoading(true);
    setErr("");
    api<any[]>(`/api/attendance?courseId=${courseId}&date=${date}`)
      .then((r) => {
        if (!alive) return;
        setRows(r.data);
        setMarks(Object.fromEntries(r.data.map((s) => [s.studentId, (s.status as St) ?? "present"])));
      })
      .catch((e) => alive && setErr(e.message))
      .finally(() => alive && setLoading(false));
    return () => { alive = false; };
  }, [courseId, date]);

  const counts = Object.values(marks).reduce((a, s) => ({ ...a, [s]: (a[s] ?? 0) + 1 }), {} as Record<string, number>);
  const btn = (active: boolean, tone: string) => cx("h-8 min-w-16 rounded-md border px-2.5 text-xs font-medium transition-colors", active ? tone : "border-zinc-200 bg-white text-zinc-500 hover:bg-zinc-50");

  return (
    <Card padded={false}>
      <Toolbar>
        <FilterSelect label="Course" value={courseId} onChange={setCourseId} placeholder="Select course…" options={courses.map((c) => ({ value: c.id, label: `${c.code} · ${c.name}` }))} />
        <input type="date" aria-label="Date" value={date} max={todayISO()} onChange={(e) => setDate(e.target.value)} className="rounded-lg border border-zinc-200 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100" />
        {rows.length > 0 && <div className="ml-auto flex items-center gap-3 text-xs text-zinc-500"><span>Present {counts.present ?? 0}</span><span>Late {counts.late ?? 0}</span><span>Absent {counts.absent ?? 0}</span>
          <Button size="sm" variant="secondary" onClick={() => setMarks(Object.fromEntries(rows.map((r) => [r.studentId, "present" as St])))}><Check className="h-3.5 w-3.5" /> All present</Button></div>}
      </Toolbar>
      {!courseId ? <EmptyState title="Select a course" description="Choose a course and date to mark the class register." /> : err ? <p className="p-6 text-sm text-red-600">{err}</p> : loading ? <div className="space-y-2 p-5">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-9" />)}</div> : rows.length === 0 ? <EmptyState title="No enrolled students" description="Enrol students in this course first." /> : (
        <>
          <ul className="divide-y divide-zinc-100">
            {rows.map((r) => (
              <li key={r.studentId} className="flex items-center justify-between gap-3 px-5 py-2.5">
                <div><p className="text-sm font-medium text-zinc-800">{r.name}</p><p className="text-xs text-zinc-500">{r.studentCode}</p></div>
                <div className="flex gap-1.5" role="group" aria-label={`Attendance for ${r.name}`}>
                  <button className={btn(marks[r.studentId] === "present", "border-emerald-300 bg-emerald-50 text-emerald-700")} onClick={() => setMarks((m) => ({ ...m, [r.studentId]: "present" }))}>Present</button>
                  <button className={btn(marks[r.studentId] === "late", "border-amber-300 bg-amber-50 text-amber-700")} onClick={() => setMarks((m) => ({ ...m, [r.studentId]: "late" }))}>Late</button>
                  <button className={btn(marks[r.studentId] === "absent", "border-red-300 bg-red-50 text-red-700")} onClick={() => setMarks((m) => ({ ...m, [r.studentId]: "absent" }))}>Absent</button>
                </div>
              </li>
            ))}
          </ul>
          <div className="flex justify-end border-t border-zinc-100 px-5 py-3">
            <Button loading={saving} onClick={async () => {
              setSaving(true);
              try {
                const r = await post<any>("/api/attendance", { courseId: Number(courseId), date, records: rows.map((s) => ({ studentId: s.studentId, status: marks[s.studentId] })) });
                toast.success(`Attendance saved for ${r.data.saved} students${r.data.alerts ? ` · ${r.data.alerts} alerts sent` : ""}`);
              } catch (e) { toast.error((e as Error).message); }
              setSaving(false);
            }}>Save attendance</Button>
          </div>
        </>
      )}
    </Card>
  );
}

function Records({ courses, students }: { courses: any[]; students: any[] }) {
  const user = useAuth();
  const sp = useSearchParams();
  const [f, setF] = useState({ courseId: "", studentId: sp.get("studentId") ?? "", from: "", to: "", status: "" });
  const [page, setPage] = useState(1);
  const q = new URLSearchParams();
  Object.entries(f).forEach(([k, v]) => v && q.set(k, v));
  const summary = useApi<any>(`/api/attendance/summary?${q}`);
  q.set("page", String(page));
  q.set("limit", "12");
  const recs = useApi<any[]>(`/api/attendance/records?${q}`);
  const set = (k: string) => (v: string) => { setF((x) => ({ ...x, [k]: v })); setPage(1); };
  const s = summary.data;
  const showStudents = user.role !== "student";

  return (
    <div className="space-y-6">
      <Card padded={false}>
        <Toolbar>
          <FilterSelect label="Course" value={f.courseId} onChange={set("courseId")} placeholder="All courses" options={courses.map((c) => ({ value: c.id, label: c.code }))} />
          {showStudents && students.length > 0 && <FilterSelect label="Student" value={f.studentId} onChange={set("studentId")} placeholder="All students" options={students.map((x) => ({ value: x.id, label: x.name }))} />}
          <FilterSelect label="Status" value={f.status} onChange={set("status")} placeholder="Any status" options={[{ value: "present", label: "Present" }, { value: "late", label: "Late" }, { value: "absent", label: "Absent" }]} />
          <label className="flex items-center gap-2 text-xs text-zinc-500">From <input type="date" value={f.from} onChange={(e) => set("from")(e.target.value)} className="rounded-lg border border-zinc-200 px-2.5 py-1.5 text-sm text-zinc-700" /></label>
          <label className="flex items-center gap-2 text-xs text-zinc-500">To <input type="date" value={f.to} onChange={(e) => set("to")(e.target.value)} className="rounded-lg border border-zinc-200 px-2.5 py-1.5 text-sm text-zinc-700" /></label>
          <Button variant="secondary" size="sm" className="sm:ml-auto" disabled={!s?.byStudent?.length} onClick={() => downloadCSV("attendance-report.csv", s.byStudent.map((x: any) => ({ studentId: x.studentCode, name: x.name, present: x.present, late: x.late, absent: x.absent, total: x.total, percentage: x.pct })))}><Download className="h-3.5 w-3.5" /> Export report</Button>
        </Toolbar>
        {summary.loading ? <div className="p-5"><Skeleton className="h-24" /></div> : s && (
          <div className="grid grid-cols-2 gap-4 p-5 lg:grid-cols-4">
            <Stat label="Attendance rate" value={s.overall.pct == null ? "—" : `${s.overall.pct}%`} sub={`Threshold ${s.threshold}%`} />
            <Stat label="Present" value={s.overall.present} /><Stat label="Late" value={s.overall.late} /><Stat label="Absent" value={s.overall.absent} />
          </div>
        )}
      </Card>

      {s && s.byDay.length > 0 && (
        <Card title="Daily attendance"><TrendChart data={s.byDay.map((d: any) => ({ ...d, label: fmtDate(d.date).slice(0, 6) }))} series={[{ key: "present", label: "Present", color: "#771f3b" }, { key: "late", label: "Late", color: "#d4a373" }, { key: "absent", label: "Absent", color: "#d4d4d8" }]} kind="bar" stacked height={220} /></Card>
      )}

      {showStudents && s && s.byStudent.length > 0 && (
        <Card padded={false} title="Attendance percentage by student">
          <DataTable rows={s.byStudent} rowKey={(r: any) => r.studentId}
            columns={[
              { header: "Student", cell: (r: any) => <div><p className="font-medium text-zinc-900">{r.name}</p><p className="text-xs text-zinc-500">{r.studentCode}</p></div> },
              { header: "Present", cell: (r: any) => r.present, hideOnMobile: true }, { header: "Late", cell: (r: any) => r.late, hideOnMobile: true }, { header: "Absent", cell: (r: any) => r.absent, hideOnMobile: true },
              { header: "Rate", cell: (r: any) => <Badge tone={pctTone(r.pct, s.threshold)}>{r.pct}%</Badge> },
              { header: "", cell: (r: any) => r.pct < s.threshold ? <span className="text-xs text-red-600">Below threshold</span> : null },
            ]} />
        </Card>
      )}

      <Card padded={false} title="Attendance history">
        <DataTable rows={recs.data ?? []} loading={recs.loading} error={recs.error} onRetry={recs.reload} rowKey={(r: any) => r.id} empty={<EmptyState title="No attendance records" description="Adjust the filters or date range." />}
          columns={[
            { header: "Date", cell: (r: any) => fmtDate(r.date) },
            ...(showStudents ? [{ header: "Student", cell: (r: any) => r.student }] : []),
            { header: "Course", cell: (r: any) => `${r.courseCode} · ${r.course}`, hideOnMobile: true },
            { header: "Status", cell: (r: any) => <Badge status={r.status}>{r.status}</Badge> },
          ]} />
        <Pagination meta={recs.meta} onPage={setPage} />
      </Card>
    </div>
  );
}

function Inner() {
  const user = useAuth();
  const canMark = user.role === "institution_admin" || user.role === "teacher";
  const [tab, setTab] = useState(canMark ? "mark" : "records");
  const courses = useApi<any[]>("/api/courses?all=1");
  const students = useApi<any[]>(user.role === "student" ? null : "/api/students?limit=100");
  return (
    <div>
      <PageHeader title="Attendance" description={canMark ? "Mark class registers and review attendance reports." : "Attendance records and percentages."} />
      {canMark && <Tabs value={tab} onChange={setTab} tabs={[{ value: "mark", label: "Mark attendance" }, { value: "records", label: "Records & reports" }]} />}
      {tab === "mark" && canMark ? <MarkSheet courses={(courses.data ?? []).filter((c) => c.status === "active")} /> : <Records courses={courses.data ?? []} students={students.data ?? []} />}
    </div>
  );
}

export default function AttendancePage() {
  return <Suspense fallback={<Skeleton className="h-64" />}><Inner /></Suspense>;
}
