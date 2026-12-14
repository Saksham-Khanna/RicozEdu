"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { ArrowLeft, Download, FileText, Plus, Printer, Trash2, X } from "lucide-react";
import { useAuth } from "@/components/auth-context";
import { useConfirm, useToast } from "@/components/feedback";
import { Avatar, Badge, Button, Card, DataTable, EmptyState, ErrorState, FormModal, KV, ProgressBar, Skeleton, Stat, Tabs, pctTone } from "@/components/ui";
import { del, downloadCSV, post, useApi } from "@/lib/api";
import { fmtDate } from "@/lib/shared";

/* eslint-disable @typescript-eslint/no-explicit-any */
export default function StudentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const user = useAuth();
  const toast = useToast();
  const confirm = useConfirm();
  const isAdmin = user.role === "institution_admin";
  const { data: s, loading, error, reload } = useApi<any>(`/api/students/${id}`);
  const courses = useApi<any[]>(isAdmin ? "/api/courses?all=1" : null);
  const [tab, setTab] = useState("overview");
  const [enrol, setEnrol] = useState(false);
  const [reportModal, setReportModal] = useState(false);

  if (loading) return <Skeleton className="h-80" />;
  if (error || !s) return <Card><ErrorState message={error ?? "Not found"} onRetry={reload} /></Card>;

  const a = s.attendance;
  const total = a.present + a.late + a.absent;
  const pct = total ? Math.round(((a.present + a.late) / total) * 100) : null;
  const enrolledIds = new Set(s.enrolments.map((e: any) => e.courseId));
  const avail = (courses.data ?? []).filter((c) => !enrolledIds.has(c.id) && c.status === "active");

  return (
    <div>
      <Link href="/students" className="mb-4 inline-flex items-center gap-1.5 text-sm text-zinc-500 hover:text-zinc-800"><ArrowLeft className="h-4 w-4" /> Back to students</Link>
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <Avatar name={s.name} size={12} />
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-zinc-900">{s.name}</h1>
            <p className="text-sm text-zinc-500">{s.studentCode} · {s.department ?? "No department"} · <Badge status={s.status}>{s.status}</Badge></p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button onClick={() => setReportModal(true)}><FileText className="h-4 w-4" /> Download Report Card</Button>
          {s.results.length > 0 && (
            <Button variant="secondary" onClick={() => downloadCSV(`${s.studentCode}-results.csv`, s.results.map((r: any) => ({ student: s.name, studentId: s.studentCode, course: r.course, exam: r.exam, date: r.examDate, marks: r.marks, total: r.totalMarks, grade: r.grade })))}><Download className="h-4 w-4" /> Download results</Button>
          )}
        </div>
      </div>

      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Courses" value={s.enrolments.length} />
        <Stat label="Attendance" value={pct == null ? "—" : `${pct}%`} sub={`${a.present} present · ${a.late} late · ${a.absent} absent`} />
        <Stat label="Published results" value={s.results.length} />
        <Stat label="Average score" value={s.results.length ? `${Math.round(s.results.reduce((x: number, r: any) => x + (Number(r.marks) / r.totalMarks) * 100, 0) / s.results.length)}%` : "—"} />
      </div>

      <Tabs value={tab} onChange={setTab} tabs={[{ value: "overview", label: "Overview" }, { value: "courses", label: "Courses", count: s.enrolments.length }, { value: "attendance", label: "Attendance" }, { value: "results", label: "Results", count: s.results.length }]} />

      {tab === "overview" && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card title="Personal information"><dl className="grid grid-cols-2 gap-4"><KV label="Date of birth" value={fmtDate(s.dateOfBirth)} /><KV label="Gender" value={<span className="capitalize">{s.gender}</span>} /><KV label="Admission date" value={fmtDate(s.admissionDate)} /><KV label="Department" value={s.department} /><div className="col-span-2"><KV label="Address" value={s.address} /></div></dl></Card>
          <Card title="Contact & guardian"><dl className="grid grid-cols-2 gap-4"><KV label="Email" value={s.email} /><KV label="Phone" value={s.phone} /><KV label="Guardian" value={s.guardianName} /><KV label="Guardian phone" value={s.guardianPhone} /><div className="col-span-2"><KV label="Guardian email" value={s.guardianEmail} /></div></dl></Card>
        </div>
      )}

      {tab === "courses" && (
        <Card padded={false} title="Enrolled courses" action={isAdmin && <Button size="sm" onClick={() => setEnrol(true)}><Plus className="h-3.5 w-3.5" /> Enrol in course</Button>}>
          <DataTable rows={s.enrolments} rowKey={(r: any) => r.courseId} empty={<EmptyState title="Not enrolled in any course" />}
            columns={[
              { header: "Course", cell: (r: any) => <Link href={`/courses/${r.courseId}`} className="font-medium text-zinc-900 hover:text-brand-700">{r.code} · {r.name}</Link> },
              { header: "Progress", cell: (r: any) => <div className="w-32"><p className="mb-1 text-xs text-zinc-500">{r.progress}%</p><ProgressBar value={r.progress} /></div> },
              { header: "Attendance", cell: (r: any) => r.sessions ? <Badge tone={pctTone(Math.round((r.attended / r.sessions) * 100))}>{Math.round((r.attended / r.sessions) * 100)}%</Badge> : "—" },
              { header: "Status", cell: (r: any) => <Badge status={r.status}>{r.status}</Badge> },
              ...(isAdmin ? [{ header: "", className: "text-right", cell: (r: any) => <Button size="sm" variant="ghost" aria-label="Unenrol" onClick={async () => {
                if (!(await confirm({ title: "Remove from course?", message: `${s.name} will be unenrolled from ${r.code}.`, confirmLabel: "Remove", danger: true }))) return;
                try { await del(`/api/courses/${r.courseId}/enrolments?studentId=${s.id}`); toast.success("Enrolment removed"); reload(); } catch (e) { toast.error((e as Error).message); }
              }}><Trash2 className="h-4 w-4 text-red-500" /></Button> }] : []),
            ]} />
        </Card>
      )}

      {tab === "attendance" && (
        <Card padded={false} title="Recent attendance" action={<Link href={`/attendance?studentId=${s.id}`} className="text-xs font-medium text-brand-700 hover:underline">Full history</Link>}>
          <DataTable rows={s.attendanceHistory} rowKey={(r: any) => r.date + r.course} empty={<EmptyState title="No attendance recorded" />}
            columns={[{ header: "Date", cell: (r: any) => fmtDate(r.date) }, { header: "Course", cell: (r: any) => r.course }, { header: "Status", cell: (r: any) => <Badge status={r.status}>{r.status}</Badge> }]} />
        </Card>
      )}

      {tab === "results" && (
        <Card padded={false} title="Published examination results">
          <DataTable rows={s.results} rowKey={(r: any) => r.id} empty={<EmptyState title="No published results" description="Results appear here once the examiner publishes them." />}
            columns={[
              { header: "Examination", cell: (r: any) => <Link href={`/exams/${r.examId}`} className="font-medium text-zinc-900 hover:text-brand-700">{r.exam}</Link> },
              { header: "Course", cell: (r: any) => r.course, hideOnMobile: true },
              { header: "Date", cell: (r: any) => fmtDate(r.examDate), hideOnMobile: true },
              { header: "Marks", cell: (r: any) => `${Number(r.marks)} / ${r.totalMarks}` },
              { header: "Grade", cell: (r: any) => <Badge status={r.grade}>{r.grade}</Badge> },
            ]} />
        </Card>
      )}

      <FormModal open={enrol} onClose={() => setEnrol(false)} title="Enrol in course" fields={[{ name: "courseId", label: "Course", type: "select", required: true, full: true, options: avail.map((c) => ({ value: c.id, label: `${c.code} — ${c.name}` })) }]} submitLabel="Enrol" size="sm"
        onSubmit={async (v) => { await post(`/api/courses/${v.courseId}/enrolments`, { studentIds: [s.id] }); setEnrol(false); toast.success("Student enrolled"); reload(); }} />

      <ReportCardModal student={s} open={reportModal} onClose={() => setReportModal(false)} />
    </div>
  );
}

function ReportCardModal({ student, open, onClose }: { student: any; open: boolean; onClose: () => void }) {
  if (!open) return null;
  const a = student.attendance;
  const total = a.present + a.late + a.absent;
  const pct = total ? Math.round(((a.present + a.late) / total) * 100) : null;
  const avgScore = student.results.length ? Math.round(student.results.reduce((x: number, r: any) => x + (Number(r.marks) / r.totalMarks) * 100, 0) / student.results.length) : null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 print:p-0 print:bg-white print:static">
      <div className="max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-xl bg-white shadow-2xl print:max-h-none print:shadow-none print:w-full">
        {/* Top Action Bar - Hidden in print */}
        <div className="flex items-center justify-between border-b border-zinc-200 px-6 py-4 print:hidden">
          <div>
            <h3 className="text-base font-semibold text-zinc-900">Official Academic Report Card</h3>
            <p className="text-xs text-zinc-500">Preview institutional report card & transcript for {student.name}</p>
          </div>
          <div className="flex items-center gap-2">
            <Button onClick={() => window.print()}><Printer className="h-4 w-4" /> Print / Save PDF</Button>
            <Button variant="secondary" onClick={onClose}><X className="h-4 w-4" /> Close</Button>
          </div>
        </div>

        {/* Printable Report Card Content */}
        <div className="p-8 print:p-6 space-y-6">
          {/* Header */}
          <div className="border-b border-zinc-300 pb-6 text-center">
            <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-brand-700 text-white font-bold text-lg mb-2">RE</div>
            <h1 className="text-2xl font-bold tracking-tight text-zinc-900">RicozEdu Enterprise Institution</h1>
            <p className="text-sm font-medium text-brand-700 mt-0.5">OFFICIAL STUDENT ACADEMIC TRANSCRIPT & REPORT CARD</p>
            <p className="text-xs text-zinc-500 mt-1">Generated on {new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}</p>
          </div>

          {/* Student Info Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 rounded-lg border border-zinc-200 bg-zinc-50 p-4 text-sm">
            <div>
              <span className="text-xs text-zinc-500 block">Student Name</span>
              <span className="font-semibold text-zinc-900">{student.name}</span>
            </div>
            <div>
              <span className="text-xs text-zinc-500 block">Student Code / ID</span>
              <span className="font-semibold text-zinc-900">{student.studentCode}</span>
            </div>
            <div>
              <span className="text-xs text-zinc-500 block">Department</span>
              <span className="font-semibold text-zinc-900">{student.department ?? "General"}</span>
            </div>
            <div>
              <span className="text-xs text-zinc-500 block">Academic Status</span>
              <span className="font-semibold text-zinc-900 capitalize">{student.status}</span>
            </div>
            <div>
              <span className="text-xs text-zinc-500 block">Email Address</span>
              <span className="font-medium text-zinc-800">{student.email}</span>
            </div>
            <div>
              <span className="text-xs text-zinc-500 block">Guardian Name</span>
              <span className="font-medium text-zinc-800">{student.guardianName || "—"}</span>
            </div>
            <div>
              <span className="text-xs text-zinc-500 block">Admission Date</span>
              <span className="font-medium text-zinc-800">{student.admissionDate ? fmtDate(student.admissionDate) : "—"}</span>
            </div>
            <div>
              <span className="text-xs text-zinc-500 block">Overall Attendance Rate</span>
              <span className="font-bold text-brand-700">{pct != null ? `${pct}%` : "—"}</span>
            </div>
          </div>

          {/* Academic Summary Cards */}
          <div className="grid grid-cols-3 gap-4 text-center">
            <div className="rounded-lg border border-zinc-200 p-3 bg-white">
              <p className="text-xs text-zinc-500">Enrolled Courses</p>
              <p className="text-xl font-bold text-zinc-900 mt-1">{student.enrolments.length}</p>
            </div>
            <div className="rounded-lg border border-zinc-200 p-3 bg-white">
              <p className="text-xs text-zinc-500">Exams Graded</p>
              <p className="text-xl font-bold text-zinc-900 mt-1">{student.results.length}</p>
            </div>
            <div className="rounded-lg border border-zinc-200 p-3 bg-white">
              <p className="text-xs text-zinc-500">Average Score</p>
              <p className="text-xl font-bold text-brand-700 mt-1">{avgScore != null ? `${avgScore}%` : "—"}</p>
            </div>
          </div>

          {/* Enrolled Courses Table */}
          <div>
            <h4 className="text-sm font-semibold text-zinc-800 mb-2">Enrolled Courses & Progress</h4>
            <div className="overflow-x-auto rounded-lg border border-zinc-200">
              <table className="w-full text-left text-xs">
                <thead className="bg-zinc-100 text-zinc-700 font-semibold border-b border-zinc-200">
                  <tr>
                    <th className="p-3">Course Code & Name</th>
                    <th className="p-3">Syllabus Progress</th>
                    <th className="p-3">Attendance</th>
                    <th className="p-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {student.enrolments.length === 0 ? (
                    <tr><td colSpan={4} className="p-4 text-center text-zinc-400">No enrolments found</td></tr>
                  ) : (
                    student.enrolments.map((e: any) => (
                      <tr key={e.courseId}>
                        <td className="p-3 font-medium text-zinc-900">{e.code} · {e.name}</td>
                        <td className="p-3">{e.progress}%</td>
                        <td className="p-3">{e.sessions ? `${Math.round((e.attended / e.sessions) * 100)}%` : "—"}</td>
                        <td className="p-3 capitalize">{e.status}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Examination Results Table */}
          <div>
            <h4 className="text-sm font-semibold text-zinc-800 mb-2">Examination Results & Grades</h4>
            <div className="overflow-x-auto rounded-lg border border-zinc-200">
              <table className="w-full text-left text-xs">
                <thead className="bg-zinc-100 text-zinc-700 font-semibold border-b border-zinc-200">
                  <tr>
                    <th className="p-3">Examination Title</th>
                    <th className="p-3">Course</th>
                    <th className="p-3">Date</th>
                    <th className="p-3">Marks Obtained</th>
                    <th className="p-3">Grade</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {student.results.length === 0 ? (
                    <tr><td colSpan={5} className="p-4 text-center text-zinc-400">No published results recorded</td></tr>
                  ) : (
                    student.results.map((r: any) => (
                      <tr key={r.id}>
                        <td className="p-3 font-medium text-zinc-900">{r.exam}</td>
                        <td className="p-3 text-zinc-600">{r.course}</td>
                        <td className="p-3 text-zinc-600">{fmtDate(r.examDate)}</td>
                        <td className="p-3 font-medium">{r.marks} / {r.totalMarks} ({Math.round((Number(r.marks) / r.totalMarks) * 100)}%)</td>
                        <td className="p-3 font-bold text-brand-700">{r.grade}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Signatures Footer */}
          <div className="pt-8 grid grid-cols-2 gap-8 text-xs text-zinc-600 border-t border-zinc-200 mt-12">
            <div>
              <div className="h-10 border-b border-zinc-400 w-48 mb-2"></div>
              <p className="font-semibold text-zinc-800">Class Teacher / Academic Advisor</p>
              <p className="text-zinc-400">Signature & Date</p>
            </div>
            <div className="text-right">
              <div className="h-10 border-b border-zinc-400 w-48 ml-auto mb-2"></div>
              <p className="font-semibold text-zinc-800">Principal / Registrar</p>
              <p className="text-zinc-400">Institution Seal & Stamp</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
