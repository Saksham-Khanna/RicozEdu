import { useState } from "react";
import { Link } from "react-router-dom";
import { Plus } from "lucide-react";
import { useAuth } from "@/context/auth-context";
import { useToast } from "@/components/feedback";
import { Badge, Button, Card, DataTable, EmptyState, FilterSelect, FormModal, PageHeader, Pagination, SearchInput, Toolbar } from "@/components/ui";
import { post, useApi, useList } from "@/services/api";

function courseFields(depts, sessions, teachers) {
  return [
    { name: "code", label: "Course Code", required: true },
    { name: "name", label: "Course Name", required: true },
    { name: "departmentId", label: "Department", type: "select", options: depts },
    { name: "sessionId", label: "Academic Session", type: "select", options: sessions },
    { name: "teacherId", label: "Assigned Teacher", type: "select", options: teachers },
    { name: "credits", label: "Credits", type: "number", min: 1, max: 10 },
    { name: "capacity", label: "Capacity", type: "number", min: 1, max: 500 },
    { name: "scheduleDays", label: "Schedule Days (e.g. Mon,Wed,Fri)" },
    { name: "startTime", label: "Start Time", type: "time" },
    { name: "endTime", label: "End Time", type: "time" },
    { name: "room", label: "Room / Location" },
    { name: "description", label: "Description", type: "textarea", full: true },
  ];
}

export default function CoursesPage() {
  const user = useAuth();
  const toast = useToast();
  const isAdmin = user.role === "institution_admin";
  const list = useList("/api/courses");
  const depts = useApi(isAdmin ? "/api/departments" : null);
  const sessions = useApi(isAdmin ? "/api/sessions" : null);
  const teachers = useApi(isAdmin ? "/api/teachers" : null);
  const [create, setCreate] = useState(false);

  const deptOpts = (depts.data ?? []).map((d) => ({ value: d.id, label: d.name }));
  const sessionOpts = (sessions.data ?? []).map((s) => ({ value: s.id, label: s.name }));
  const teacherOpts = (teachers.data ?? []).map((t) => ({ value: t.id, label: t.name }));

  const title = user.role === "teacher" ? "My courses" : user.role === "student" ? "My courses" : "Courses";

  return (
    <div>
      <PageHeader
        title={title}
        description={isAdmin ? "Create and manage course offerings, schedules and teachers." : "Explore your courses, syllabus and lectures."}
        actions={isAdmin && <Button onClick={() => setCreate(true)}><Plus className="h-4 w-4" /> Add course</Button>}
      />
      <Card padded={false}>
        <Toolbar>
          <SearchInput value={list.search} onChange={list.setSearch} placeholder="Search name, code or room" />
        </Toolbar>
        <DataTable
          rows={list.rows}
          loading={list.loading}
          error={list.error}
          onRetry={list.reload}
          rowKey={(r) => r.id}
          empty={<EmptyState title="No courses found" />}
          columns={[
            { header: "Course", cell: (r) => <Link to={`/courses/${r.id}`}><p className="font-medium text-zinc-900 hover:text-brand-700">{r.name}</p><p className="text-xs text-zinc-500">{r.code} · {r.room || "No room"}</p></Link> },
            { header: "Department", cell: (r) => r.department ?? "—", hideOnMobile: true },
            { header: "Teacher", cell: (r) => r.teacher ?? "—", hideOnMobile: true },
            { header: "Schedule", cell: (r) => r.schedule_days ? `${r.schedule_days} (${r.start_time ?? "?"}–${r.end_time ?? "?"})` : "—", hideOnMobile: true },
            { header: "Credits", cell: (r) => r.credits },
            { header: "Status", cell: (r) => <Badge status={r.status}>{r.status}</Badge> },
          ]}
        />
        <Pagination meta={list.meta} onPage={list.setPage} />
      </Card>

      <FormModal open={create} onClose={() => setCreate(false)} title="Create course" fields={courseFields(deptOpts, sessionOpts, teacherOpts)} initial={{ credits: 3, capacity: 60 }} submitLabel="Create course" size="lg"
        onSubmit={async (v) => { await post("/api/courses", v); setCreate(false); list.reload(); toast.success("Course created"); }} />
    </div>
  );
}
