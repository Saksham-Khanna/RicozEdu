import { Link } from "react-router-dom";
import { useState } from "react";
import { Activity, BookOpen, Building2, CalendarCheck, CalendarClock, ClipboardCheck, FileText, GraduationCap, UsersRound, TrendingUp } from "lucide-react";
import { useAuth } from "@/context/auth-context";
import { Donut, TrendChart } from "@/components/charts";
import { Badge, Card, EmptyState, ErrorState, PageHeader, ProgressBar, Skeleton, Stat, pctTone, Modal, DataTable, Avatar, Button } from "@/components/ui";
import { useToast, useConfirm } from "@/components/feedback";
import { useApi, post } from "@/services/api";
import { fmtDate, timeAgo } from "@/utils/shared";

function ActivityList({ items }) {
  if (!items?.length) return <EmptyState title="No activity yet" description="Actions performed on the platform will appear here." icon={<Activity className="h-5 w-5" />} />;
  return (
    <ul className="divide-y divide-zinc-100">
      {items.map((a) => (
        <li key={a.id} className="flex items-start gap-3 py-2.5 first:pt-0 last:pb-0">
          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-500" />
          <div className="min-w-0 flex-1">
            <p className="text-sm text-zinc-800">
              {a.action}
              {a.details && <span className="text-zinc-500"> — {a.details}</span>}
            </p>
            <p className="text-xs text-zinc-400">
              {a.user_name ?? "System"}
              {a.institution ? ` · ${a.institution}` : ""} · {timeAgo(a.created_at)}
            </p>
          </div>
        </li>
      ))}
    </ul>
  );
}

function ExamList({ items }) {
  if (!items?.length) return <EmptyState title="No upcoming examinations" icon={<FileText className="h-5 w-5" />} />;
  return (
    <ul className="divide-y divide-zinc-100">
      {items.map((e) => (
        <li key={e.id}>
          <Link to={`/exams/${e.id}`} className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0 hover:opacity-80">
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-zinc-800">{e.title}</p>
              <p className="text-xs text-zinc-500">{e.course}</p>
            </div>
            <div className="shrink-0 text-right">
              <p className="text-xs font-medium text-zinc-700">{fmtDate(e.exam_date)}</p>
              <Badge status={e.type}>{e.type}</Badge>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}

const attSeries = [
  { key: "present", label: "Present", color: "#771f3b" },
  { key: "late", label: "Late", color: "#d4a373" },
  { key: "absent", label: "Absent", color: "#d4d4d8" },
];

function SuperAdmin({ d }) {
  const t = d.totals;
  return (
    <>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Total institutions" value={t.institutions} sub={`${t.suspended_institutions} suspended`} icon={<Building2 className="h-4 w-4" />} />
        <Stat label="Active institutions" value={t.active_institutions} icon={<TrendingUp className="h-4 w-4" />} />
        <Stat label="Total students" value={t.students} icon={<GraduationCap className="h-4 w-4" />} />
        <Stat label="Total teachers" value={t.teachers} icon={<UsersRound className="h-4 w-4" />} />
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Card title="Platform growth · last 6 months" className="lg:col-span-2">
          <TrendChart data={d.growth} series={[{ key: "students", label: "New students" }, { key: "teachers", label: "New teachers", color: "#d4a373" }, { key: "institutions", label: "Institutions", color: "#71717a" }]} kind="bar" />
        </Card>
        <Card title="Subscription plans">
          {d.plans.length ? (
            <div>
              <Donut data={d.plans} />
              <div className="mt-3 flex flex-wrap gap-2">
                {d.plans.map((p) => (
                  <Link key={p.name} to={`/institutions?plan=${p.name}`} className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1 text-xs font-medium text-zinc-700 hover:bg-brand-50 hover:text-brand-800">
                    <span className="capitalize">{p.name}</span> ({p.value})
                  </Link>
                ))}
              </div>
            </div>
          ) : <EmptyState title="No institutions yet" />}
        </Card>
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Card title="Recent platform activity" className="lg:col-span-2"><ActivityList items={d.activity} /></Card>
        <Card title="Subscriptions ending within 30 days">
          {d.expiring.length ? (
            <ul className="divide-y divide-zinc-100">
              {d.expiring.map((i) => (
                <li key={i.id}>
                  <Link to="/institutions?filter=expiring" className="flex items-center justify-between py-2.5 first:pt-0 last:pb-0 hover:opacity-80">
                    <div>
                      <p className="text-sm font-medium text-zinc-800">{i.name}</p>
                      <p className="text-xs text-zinc-500">Ends {fmtDate(i.ends)}</p>
                    </div>
                    <Badge status={i.plan}>{i.plan}</Badge>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState title="No renewals due" />
          )}
        </Card>
      </div>
    </>
  );
}

function InstAdmin({ d }) {
  const t = d.totals;
  const [atRiskOpen, setAtRiskOpen] = useState(false);
  const atRiskApi = useApi(atRiskOpen ? "/api/dashboard/at-risk" : null);
  const toast = useToast();
  const confirm = useConfirm();

  return (
    <>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Students" value={t.students} sub={`${t.active_students} active`} icon={<GraduationCap className="h-4 w-4" />} />
        <Stat label="Teachers" value={t.teachers} sub={`${t.active_teachers} active`} icon={<UsersRound className="h-4 w-4" />} />
        <Stat label="Active courses" value={t.active_courses} sub={`${t.departments} departments`} icon={<BookOpen className="h-4 w-4" />} />
        <div onClick={() => setAtRiskOpen(true)} className="cursor-pointer transition-transform hover:scale-[1.01]" role="button" tabIndex={0} aria-label="View at-risk students">
          <Stat label="Attendance at-risk" value={d.atRisk} sub={d.atRisk ? `${d.atRisk} students below threshold (Click to view)` : "Attendance on track"} icon={<FileText className="h-4 w-4" />} />
        </div>
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Card title="Attendance overview · last 14 days" className="lg:col-span-2">
          <TrendChart data={d.attendance} series={attSeries} kind="bar" stacked />
        </Card>
        <Card title="Students by department">{d.byDept.length ? <Donut data={d.byDept} /> : <EmptyState title="No students yet" />}</Card>
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Card title="Upcoming examinations" action={<Link to="/exams" className="text-xs font-medium text-brand-700 hover:underline">View all</Link>} className="lg:col-span-2">
          <ExamList items={d.upcomingExams} />
        </Card>
        <Card title="School Events & Calendar">
          <div className="space-y-3">
            <div className="flex items-center justify-between rounded-lg bg-zinc-50 p-3">
              <div>
                <p className="text-xs font-semibold text-brand-800">Midterm Examinations</p>
                <p className="text-[11px] text-zinc-500">March 15 – March 22, 2027</p>
              </div>
              <Badge tone="brand">Upcoming</Badge>
            </div>
            <div className="flex items-center justify-between rounded-lg bg-zinc-50 p-3">
              <div>
                <p className="text-xs font-semibold text-zinc-800">Department Meeting</p>
                <p className="text-[11px] text-zinc-500">March 28, 2027 · 10:00 AM</p>
              </div>
              <Badge tone="amber">Meeting</Badge>
            </div>
          </div>
        </Card>
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card title="Recent activity"><ActivityList items={d.activity} /></Card>
        <Card title="Quick Roster & Admissions" action={<Link to="/students" className="text-xs font-medium text-brand-700 hover:underline">View all students</Link>}>
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs text-zinc-600 border-b border-zinc-100 pb-2">
              <span>Active Student Enrollment</span>
              <span className="font-semibold text-zinc-900">{t.active_students} / {t.students}</span>
            </div>
            <div className="flex items-center justify-between text-xs text-zinc-600 border-b border-zinc-100 pb-2">
              <span>Active Faculty Members</span>
              <span className="font-semibold text-zinc-900">{t.active_teachers} / {t.teachers}</span>
            </div>
            <div className="flex items-center justify-between text-xs text-zinc-600 pb-1">
              <span>System Health & Sync</span>
              <Badge tone="green">Optimal</Badge>
            </div>
          </div>
        </Card>
      </div>

      <Modal open={atRiskOpen} onClose={() => setAtRiskOpen(false)} title="At-Risk Students (Below Attendance Threshold)" size="lg">
        {atRiskApi.loading ? (
          <div className="space-y-3"><Skeleton className="h-10 w-full" /><Skeleton className="h-10 w-full" /><Skeleton className="h-10 w-full" /></div>
        ) : atRiskApi.error ? (
          <ErrorState message={atRiskApi.error} onRetry={atRiskApi.reload} />
        ) : (
          <DataTable
            rows={atRiskApi.data ?? []}
            rowKey={(r) => r.id}
            empty={<EmptyState title="No students at risk" description="All students are meeting the attendance threshold." />}
            columns={[
              { header: "Student", cell: (r) => <div className="flex items-center gap-3"><Avatar name={r.name} /><div><p className="font-medium text-zinc-900">{r.name}</p><p className="text-xs text-zinc-500">{r.student_code}</p></div></div> },
              { header: "Department", cell: (r) => r.department ?? "—" },
              { header: "Attendance", cell: (r) => <Badge tone="red">{r.attendance_pct}%</Badge> },
              { header: "Total Sessions", cell: (r) => r.total_sessions },
              {
                header: "",
                className: "text-right",
                cell: (r) => (
                  <Button size="sm" variant="secondary" onClick={async () => {
                    if (!(await confirm({ title: "Send attendance warning?", message: `Send a warning notification to ${r.name}?`, confirmLabel: "Send" }))) return;
                    try {
                      await post("/api/dashboard/warning", { studentId: r.id });
                      toast.success(`Warning sent to ${r.name}`);
                    } catch (e) {
                      toast.error(e.message);
                    }
                  }}>
                    Send Warning
                  </Button>
                ),
              },
            ]}
          />
        )}
      </Modal>
    </>
  );
}

function Teacher({ d }) {
  if (d.empty) return <EmptyState title="Teacher profile not found" description="Ask your institution administrator to complete your profile." />;
  return (
    <>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Assigned courses" value={d.courses.length} icon={<BookOpen className="h-4 w-4" />} />
        <Stat label="Total students" value={d.totals.students} icon={<GraduationCap className="h-4 w-4" />} />
        <Stat label={`Today's classes (${d.today})`} value={d.todayClasses.length} icon={<CalendarClock className="h-4 w-4" />} />
        <Stat label="Submissions to grade" value={d.totals.to_grade} icon={<ClipboardCheck className="h-4 w-4" />} />
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Card title="Today's classes" action={<Link to="/attendance" className="text-xs font-medium text-brand-700 hover:underline">Mark attendance</Link>}>
          {d.todayClasses.length ? (
            <ul className="divide-y divide-zinc-100">
              {d.todayClasses.map((c) => (
                <li key={c.id}>
                  <Link to={`/courses/${c.id}`} className="block py-2.5 first:pt-0 last:pb-0">
                    <p className="text-sm font-medium text-zinc-800">{c.code} · {c.name}</p>
                    <p className="text-xs text-zinc-500">{c.start_time ?? "—"}–{c.end_time ?? "—"} · {c.room ?? "No room"} · {c.students} students</p>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState title="No classes today" icon={<CalendarClock className="h-5 w-5" />} />
          )}
        </Card>
        <Card title="Attendance overview · last 14 days" className="lg:col-span-2">
          <TrendChart data={d.attendance} series={attSeries} kind="bar" stacked height={220} />
        </Card>
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Card title="My courses" className="lg:col-span-1">
          {d.courses.length ? (
            <ul className="space-y-4">
              {d.courses.map((c) => (
                <li key={c.id}>
                  <Link to={`/courses/${c.id}`} className="block">
                    <div className="flex justify-between text-sm"><span className="font-medium text-zinc-800">{c.code}</span><span className="text-xs text-zinc-500">{c.progress}% covered</span></div>
                    <div className="mt-1.5"><ProgressBar value={c.progress} /></div>
                  </Link>
                </li>
              ))}
            </ul>
          ) : <EmptyState title="No courses assigned" />}
        </Card>
        <Card title="Pending assignments">
          {d.pending.length ? (
            <ul className="divide-y divide-zinc-100">
              {d.pending.map((a) => (
                <li key={a.id}>
                  <Link to={`/assignments/${a.id}`} className="flex items-center justify-between py-2.5 first:pt-0 last:pb-0">
                    <div><p className="text-sm font-medium text-zinc-800">{a.title}</p><p className="text-xs text-zinc-500">Due {fmtDate(a.due_date)}</p></div>
                    <Badge tone="amber">{a.to_grade} to grade</Badge>
                  </Link>
                </li>
              ))}
            </ul>
          ) : <EmptyState title="Nothing waiting for grading" />}
        </Card>
        <Card title="Upcoming examinations"><ExamList items={d.upcomingExams} /></Card>
      </div>
    </>
  );
}

function Student({ d }) {
  if (d.empty) return <EmptyState title="Student profile not found" />;
  const pct = d.attendance?.pct;
  return (
    <>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Enrolled courses" value={d.courses.length} icon={<BookOpen className="h-4 w-4" />} />
        <Stat label="Attendance" value={pct == null ? "—" : `${pct}%`} sub={`${d.attendance?.total ?? 0} sessions recorded`} icon={<CalendarCheck className="h-4 w-4" />} />
        <Stat label="Learning progress" value={`${d.progress}%`} sub="Average course coverage" icon={<TrendingUp className="h-4 w-4" />} />
        <Stat label="Results published" value={d.results.length} icon={<FileText className="h-4 w-4" />} />
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Card title="My courses" className="lg:col-span-2" action={<Link to="/courses" className="text-xs font-medium text-brand-700 hover:underline">View all</Link>}>
          {d.courses.length ? (
            <ul className="divide-y divide-zinc-100">
              {d.courses.map((c) => (
                <li key={c.id}>
                  <Link to={`/courses/${c.id}`} className="grid items-center gap-3 py-3 first:pt-0 last:pb-0 sm:grid-cols-[1fr_180px_90px]">
                    <p className="text-sm font-medium text-zinc-800">{c.code} · <span className="font-normal text-zinc-600">{c.name}</span></p>
                    <div><p className="mb-1 text-xs text-zinc-500">Progress {c.progress}%</p><ProgressBar value={c.progress} /></div>
                    <Badge tone={pctTone(c.attendance) === "green" ? "green" : pctTone(c.attendance) === "amber" ? "amber" : "red"}>{c.attendance == null ? "No data" : `${c.attendance}% att.`}</Badge>
                  </Link>
                </li>
              ))}
            </ul>
          ) : <EmptyState title="Not enrolled in any courses" />}
        </Card>
        <Card title="Upcoming examinations"><ExamList items={d.upcomingExams} /></Card>
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card title="Upcoming assignments" action={<Link to="/assignments" className="text-xs font-medium text-brand-700 hover:underline">View all</Link>}>
          {d.assignments.length ? (
            <ul className="divide-y divide-zinc-100">
              {d.assignments.map((a) => (
                <li key={a.id}>
                  <Link to={`/assignments/${a.id}`} className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
                    <div><p className="text-sm font-medium text-zinc-800">{a.title}</p><p className="text-xs text-zinc-500">Due {fmtDate(a.due_date)}</p></div>
                    <Badge status={a.status ?? "pending"}>{a.status ?? "Not submitted"}</Badge>
                  </Link>
                </li>
              ))}
            </ul>
          ) : <EmptyState title="No assignments due" />}
        </Card>
        <Card title="Examination results">
          {d.results.length ? (
            <ul className="divide-y divide-zinc-100">
              {d.results.map((r) => (
                <li key={r.id} className="flex items-center justify-between py-2.5 first:pt-0 last:pb-0">
                  <div><p className="text-sm font-medium text-zinc-800">{r.title}</p><p className="text-xs text-zinc-500">{fmtDate(r.exam_date)}</p></div>
                  <div className="flex items-center gap-2"><span className="text-sm text-zinc-700">{r.marks}/{r.total_marks}</span><Badge status={r.grade}>{r.grade}</Badge></div>
                </li>
              ))}
            </ul>
          ) : <EmptyState title="No published results yet" />}
        </Card>
      </div>
    </>
  );
}

function Parent({ d }) {
  return (
    <>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {d.children.length ? d.children.map((c) => (
          <Link key={c.id} to={`/students/${c.id}`} className="rounded-xl border border-zinc-200 bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)] transition-colors hover:border-brand-300">
            <div className="flex items-start justify-between">
              <div><p className="font-medium text-zinc-900">{c.name}</p><p className="text-xs text-zinc-500">{c.student_code}</p></div>
              <Badge status={c.status}>{c.status}</Badge>
            </div>
            <div className="mt-4 grid grid-cols-3 gap-2 text-center">
              <div><p className="text-lg font-semibold text-zinc-900">{c.courses}</p><p className="text-[11px] text-zinc-500">Courses</p></div>
              <div><p className="text-lg font-semibold text-zinc-900">{c.attendance == null ? "—" : `${c.attendance}%`}</p><p className="text-[11px] text-zinc-500">Attendance</p></div>
              <div><p className="text-lg font-semibold text-zinc-900">{c.average == null ? "—" : `${c.average}%`}</p><p className="text-[11px] text-zinc-500">Avg. score</p></div>
            </div>
          </Link>
        )) : <Card className="md:col-span-2 xl:col-span-3"><EmptyState title="No linked students" description="Ask the institution to link your account to your child's profile." /></Card>}
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card title="Academic performance" action={<Link to="/reports" className="text-xs font-medium text-brand-700 hover:underline">Progress reports</Link>}>
          {d.performance.length ? (
            <ul className="space-y-3.5">
              {d.performance.map((p, i) => (
                <li key={i}>
                  <div className="flex justify-between text-sm"><span className="text-zinc-800">{p.student} · <span className="text-zinc-500">{p.title}</span></span><span className="font-medium text-zinc-700">{p.pct}% · {p.grade}</span></div>
                  <div className="mt-1.5"><ProgressBar value={p.pct} tone={p.pct >= 60 ? "green" : p.pct >= 40 ? "amber" : "red"} /></div>
                </li>
              ))}
            </ul>
          ) : <EmptyState title="No published results yet" />}
        </Card>
        <Card title="Recent activity · attendance">
          {d.recent.length ? (
            <ul className="divide-y divide-zinc-100">
              {d.recent.map((r, i) => (
                <li key={i} className="flex items-center justify-between py-2.5 first:pt-0 last:pb-0">
                  <div><p className="text-sm text-zinc-800">{r.student} · {r.code}</p><p className="text-xs text-zinc-500">{fmtDate(r.date)}</p></div>
                  <Badge status={r.status}>{r.status}</Badge>
                </li>
              ))}
            </ul>
          ) : <EmptyState title="No attendance recorded yet" />}
        </Card>
      </div>
    </>
  );
}

export default function DashboardPage() {
  const user = useAuth();
  const { data, loading, error, reload } = useApi("/api/dashboard");
  const first = user.name.split(" ")[0];

  let body;
  if (loading) {
    body = (
      <div className="space-y-6">
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-24" />)}</div>
        <div className="grid gap-6 lg:grid-cols-3"><Skeleton className="h-72 lg:col-span-2" /><Skeleton className="h-72" /></div>
      </div>
    );
  } else if (error || !data) body = <Card><ErrorState message={error ?? "No data"} onRetry={reload} /></Card>;
  else if (data.role === "super_admin") body = <SuperAdmin d={data} />;
  else if (data.role === "institution_admin") body = <InstAdmin d={data} />;
  else if (data.role === "teacher") body = <Teacher d={data} />;
  else if (data.role === "student") body = <Student d={data} />;
  else body = <Parent d={data} />;

  return (
    <div>
      <PageHeader title={`Welcome back, ${first}`} description={user.institutionName ?? "Platform overview"} />
      {body}
    </div>
  );
}
