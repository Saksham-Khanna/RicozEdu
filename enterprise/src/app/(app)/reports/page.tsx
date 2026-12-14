"use client";

import Link from "next/link";
import { useState } from "react";
import { Download } from "lucide-react";
import { useAuth } from "@/components/auth-context";
import { Donut, TrendChart } from "@/components/charts";
import { Badge, Button, Card, DataTable, EmptyState, ErrorState, FilterSelect, PageHeader, Skeleton, Stat, pctTone } from "@/components/ui";
import { downloadCSV, useApi } from "@/lib/api";

/* eslint-disable @typescript-eslint/no-explicit-any */
function Platform({ d }: { d: any }) {
  return (
    <div className="space-y-6">
      <Card title="Students and teachers by institution">
        <TrendChart data={d.institutions.map((i: any) => ({ label: i.code, students: i.students, teachers: i.teachers, courses: i.courses }))} series={[{ key: "students", label: "Students" }, { key: "teachers", label: "Teachers", color: "#d4a373" }, { key: "courses", label: "Courses", color: "#71717a" }]} kind="bar" />
      </Card>
      <Card padded={false} title="Institution-wise report" action={<Button size="sm" variant="secondary" onClick={() => downloadCSV("institution-report.csv", d.institutions.map((i: any) => ({ institution: i.name, code: i.code, status: i.status, plan: i.plan, students: i.students, teachers: i.teachers, activeCourses: i.courses, attendancePct: i.attendance ?? "", averageScorePct: i.average ?? "" })))}><Download className="h-3.5 w-3.5" /> Export</Button>}>
        <DataTable rows={d.institutions} rowKey={(r: any) => r.id}
          columns={[
            { header: "Institution", cell: (r: any) => <div><p className="font-medium text-zinc-900">{r.name}</p><p className="text-xs text-zinc-500">{r.code}</p></div> },
            { header: "Status", cell: (r: any) => <Badge status={r.status}>{r.status}</Badge> },
            { header: "Plan", cell: (r: any) => <Badge status={r.plan}>{r.plan}</Badge>, hideOnMobile: true },
            { header: "Students", cell: (r: any) => r.students }, { header: "Teachers", cell: (r: any) => r.teachers, hideOnMobile: true }, { header: "Active courses", cell: (r: any) => r.courses, hideOnMobile: true },
            { header: "Attendance", cell: (r: any) => r.attendance == null ? "—" : <Badge tone={pctTone(r.attendance)}>{r.attendance}%</Badge> },
            { header: "Avg. score", cell: (r: any) => r.average == null ? "—" : `${r.average}%`, hideOnMobile: true },
          ]} />
      </Card>
    </div>
  );
}

function Institution({ d }: { d: any }) {
  const t = d.totals;
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        <Stat label="Students" value={t.students} /><Stat label="Teachers" value={t.teachers} /><Stat label="Active courses" value={t.active_courses} />
        <Stat label="Attendance rate" value={t.attendance == null ? "—" : `${t.attendance}%`} /><Stat label="Pass rate" value={t.pass_rate == null ? "—" : `${t.pass_rate}%`} sub={t.average == null ? undefined : `Average score ${t.average}%`} />
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Attendance by course (%)">{d.attendanceByCourse.length ? <TrendChart data={d.attendanceByCourse.map((x: any) => ({ label: x.name, attendance: x.value }))} series={[{ key: "attendance", label: "Attendance %" }]} kind="bar" percent /> : <EmptyState title="No attendance data" />}</Card>
        <Card title="Examination performance by course (avg %)">{d.performanceByCourse.length ? <TrendChart data={d.performanceByCourse.map((x: any) => ({ label: x.name, average: x.value }))} series={[{ key: "average", label: "Average %", color: "#d4a373" }]} kind="bar" percent /> : <EmptyState title="No results yet" />}</Card>
        <Card title="Attendance trend · 6 months"><TrendChart data={d.trend} series={[{ key: "attendance", label: "Attendance %" }]} kind="line" percent /></Card>
        <Card title="Grade distribution">{d.grades.length ? <Donut data={d.grades} /> : <EmptyState title="No grades recorded" />}</Card>
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card padded={false} title="Top performing students" action={<Button size="sm" variant="secondary" disabled={!d.top.length} onClick={() => downloadCSV("top-students.csv", d.top.map((s: any) => ({ studentId: s.student_code, name: s.name, averagePct: s.average, exams: s.exams })))}><Download className="h-3.5 w-3.5" /> Export</Button>}>
          <DataTable rows={d.top} rowKey={(r: any) => r.id} empty={<EmptyState title="No results yet" />}
            columns={[{ header: "Student", cell: (r: any) => <Link href={`/students/${r.id}`} className="font-medium text-zinc-900 hover:text-brand-700">{r.name}</Link> }, { header: "Exams", cell: (r: any) => r.exams }, { header: "Average", cell: (r: any) => <Badge tone="green">{r.average}%</Badge> }]} />
        </Card>
        <Card padded={false} title="Attendance at risk" action={<Button size="sm" variant="secondary" disabled={!d.atRisk.length} onClick={() => downloadCSV("at-risk-students.csv", d.atRisk.map((s: any) => ({ studentId: s.student_code, name: s.name, attendancePct: s.attendance, sessions: s.sessions })))}><Download className="h-3.5 w-3.5" /> Export</Button>}>
          <DataTable rows={d.atRisk} rowKey={(r: any) => r.id} empty={<EmptyState title="Everyone is on track" description="No student is below the attendance threshold." />}
            columns={[{ header: "Student", cell: (r: any) => <Link href={`/students/${r.id}`} className="font-medium text-zinc-900 hover:text-brand-700">{r.name}</Link> }, { header: "Sessions", cell: (r: any) => r.sessions }, { header: "Attendance", cell: (r: any) => <Badge tone="red">{r.attendance}%</Badge> }]} />
        </Card>
      </div>
    </div>
  );
}

function StudentReport({ id, setId }: { id: string; setId: (v: string) => void }) {
  const user = useAuth();
  const { data: d, loading, error, reload } = useApi<any>(`/api/reports${id ? `?studentId=${id}` : ""}`);
  if (loading && !d) return <Skeleton className="h-80" />;
  if (error || !d) return <Card><ErrorState message={error ?? "No data"} onRetry={reload} /></Card>;
  if (!d.student) return <Card><EmptyState title="No student profile linked" /></Card>;
  const att = d.attendance.length ? Math.round(d.attendance.reduce((a: number, x: any) => a + x.value, 0) / d.attendance.length) : null;
  return (
    <div className="space-y-6">
      {user.role === "parent" && d.children.length > 1 && (
        <div className="flex items-center gap-2"><span className="text-sm text-zinc-500">Student</span><FilterSelect value={id || String(d.student.id)} onChange={setId} placeholder="Select student" options={d.children.map((c: any) => ({ value: c.id, label: c.name }))} /></div>
      )}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Student ID" value={<span className="text-lg">{d.student.code}</span>} /><Stat label="Average score" value={d.average == null ? "—" : `${d.average}%`} />
        <Stat label="Attendance" value={att == null ? "—" : `${att}%`} /><Stat label="Exams taken" value={d.exams.length} />
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Examination performance vs class average" action={<Button size="sm" variant="secondary" disabled={!d.exams.length} onClick={() => downloadCSV(`${d.student.code}-progress-report.csv`, d.exams.map((e: any) => ({ exam: e.title, course: e.code, date: e.exam_date, marks: e.marks, total: e.total_marks, percentage: e.pct, grade: e.grade, classAveragePct: e.class_average })))}><Download className="h-3.5 w-3.5" /> Download</Button>}>
          {d.exams.length ? <TrendChart data={d.exams.map((e: any) => ({ label: e.code, score: e.pct, classAverage: e.class_average }))} series={[{ key: "score", label: "Score %" }, { key: "classAverage", label: "Class average %", color: "#a1a1aa" }]} kind="bar" percent /> : <EmptyState title="No published results yet" />}
        </Card>
        <Card title="Attendance by course (%)">{d.attendance.length ? <TrendChart data={d.attendance.map((a: any) => ({ label: a.name, attendance: a.value }))} series={[{ key: "attendance", label: "Attendance %", color: "#d4a373" }]} kind="bar" percent /> : <EmptyState title="No attendance recorded" />}</Card>
      </div>
      <Card padded={false} title="Results">
        <DataTable rows={d.exams} rowKey={(r: any) => r.exam_id} empty={<EmptyState title="No published results" />}
          columns={[{ header: "Examination", cell: (r: any) => <Link href={`/exams/${r.exam_id}`} className="font-medium text-zinc-900 hover:text-brand-700">{r.title}</Link> }, { header: "Course", cell: (r: any) => r.code, hideOnMobile: true }, { header: "Marks", cell: (r: any) => `${r.marks}/${r.total_marks}` }, { header: "Score", cell: (r: any) => `${r.pct}%` }, { header: "Grade", cell: (r: any) => <Badge status={r.grade}>{r.grade}</Badge> }, { header: "Class avg", cell: (r: any) => r.class_average == null ? "—" : `${r.class_average}%`, hideOnMobile: true }]} />
      </Card>
      <Card padded={false} title="Assignment performance">
        <DataTable rows={d.submissions} rowKey={(r: any) => r.title + r.code} empty={<EmptyState title="No submissions yet" />}
          columns={[{ header: "Assignment", cell: (r: any) => r.title }, { header: "Course", cell: (r: any) => r.code, hideOnMobile: true }, { header: "Status", cell: (r: any) => <Badge status={r.status}>{r.status}</Badge> }, { header: "Marks", cell: (r: any) => r.marks == null ? "—" : `${r.marks}/${r.max_marks}` }, { header: "Feedback", cell: (r: any) => <span className="line-clamp-1 max-w-xs text-xs text-zinc-500">{r.feedback ?? "—"}</span>, hideOnMobile: true }]} />
      </Card>
    </div>
  );
}

export default function ReportsPage() {
  const user = useAuth();
  const [sid, setSid] = useState("");
  const isStudentLike = user.role === "student" || user.role === "parent";
  const inst = useApi<any>(isStudentLike ? null : "/api/reports");
  const title = user.role === "super_admin" ? "Platform reports" : isStudentLike ? (user.role === "parent" ? "Progress reports" : "My performance") : "Reports & analytics";

  return (
    <div>
      <PageHeader title={title} description="Live analytics computed from your institution's records." />
      {isStudentLike ? <StudentReport id={sid} setId={setSid} /> : inst.loading ? <Skeleton className="h-96" /> : inst.error || !inst.data ? <Card><ErrorState message={inst.error ?? "No data"} onRetry={inst.reload} /></Card> : inst.data.kind === "platform" ? <Platform d={inst.data} /> : <Institution d={inst.data} />}
    </div>
  );
}
