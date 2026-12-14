import { useEffect, useState } from "react";
import { CalendarCheck, Check, Plus } from "lucide-react";
import { useAuth } from "@/context/auth-context";
import { useToast, useConfirm } from "@/components/feedback";
import { Badge, Button, Card, DataTable, EmptyState, FilterSelect, Input, Modal, PageHeader, Toolbar } from "@/components/ui";
import { api, post, useApi, useList } from "@/services/api";
import { todayISO, fmtDate, datePresets } from "@/utils/shared";

export default function AttendancePage() {
  const user = useAuth();
  const toast = useToast();
  const confirm = useConfirm();
  const canMark = user.role === "institution_admin" || user.role === "teacher";
  const list = useList("/api/attendance", { date: todayISO(), courseId: "" });
  const coursesApi = useApi(canMark ? "/api/courses?all=1" : null);

  const [markOpen, setMarkOpen] = useState(false);
  const [markCourseId, setMarkCourseId] = useState("");
  const [markDate, setMarkDate] = useState(todayISO());
  const [roster, setRoster] = useState([]);
  const [statuses, setStatuses] = useState({});
  const [loadingRoster, setLoadingRoster] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!markOpen || !markCourseId || !markDate) return;
    let alive = true;
    setLoadingRoster(true);
    Promise.all([
      api(`/api/courses/${markCourseId}/enrolments`),
      api(`/api/attendance?courseId=${markCourseId}&date=${markDate}`),
    ])
      .then(([enrolRes, attRes]) => {
        if (!alive) return;
        const students = enrolRes.data || [];
        const existingAtt = attRes.data || [];
        setRoster(students);
        const map = {};
        students.forEach((s) => {
          const found = existingAtt.find((a) => a.student_id === s.student_id || a.student_code === s.student_code);
          map[s.student_id] = found ? found.status : "present";
        });
        setStatuses(map);
      })
      .catch((e) => {
        if (alive) toast.error(e.message);
      })
      .finally(() => {
        if (alive) setLoadingRoster(false);
      });
    return () => {
      alive = false;
    };
  }, [markOpen, markCourseId, markDate, toast]);

  async function handleSave() {
    if (!markCourseId || !markDate || !roster.length) return;
    if (!(await confirm({ title: "Save attendance?", message: `Save attendance for ${roster.length} students on ${fmtDate(markDate)}?`, confirmLabel: "Save" }))) return;
    setSaving(true);
    try {
      const records = roster.map((s) => ({ studentId: s.student_id, status: statuses[s.student_id] || "present" }));
      await post("/api/attendance", { courseId: markCourseId, date: markDate, records });
      toast.success("Attendance saved successfully");
      setMarkOpen(false);
      list.reload();
    } catch (e) {
      toast.error(e.message);
    }
    setSaving(false);
  }

  return (
    <div>
      <PageHeader
        title="Attendance"
        description={canMark ? "Mark daily attendance for your courses and view historical records." : "View attendance records."}
        actions={
          canMark && (
            <Button onClick={() => setMarkOpen(true)}>
              <CalendarCheck className="h-4 w-4" /> Mark attendance
            </Button>
          )
        }
      />
      <Card padded={false}>
        <Toolbar>
          <FilterSelect value={list.filters.courseId} onChange={(v) => list.setFilter("courseId", v)} placeholder="All courses" options={(coursesApi.data ?? []).map((c) => ({ value: c.id, label: `${c.code} · ${c.name}` }))} />
          <Input type="date" value={list.filters.date} onChange={(e) => list.setFilter("date", e.target.value)} className="w-auto" />
          <div className="flex items-center gap-1.5 ml-auto">
            <Button size="sm" variant="secondary" onClick={() => list.setFilter("date", todayISO())}>Today</Button>
            <Button size="sm" variant="secondary" onClick={() => list.setFilter("date", "")}>All Dates</Button>
          </div>
        </Toolbar>
        <DataTable
          rows={list.rows}
          loading={list.loading}
          error={list.error}
          onRetry={list.reload}
          rowKey={(r) => r.id}
          empty={<EmptyState title="No attendance records found" description="Select a course or date filter, or mark new attendance." />}
          columns={[
            { header: "Date", cell: (r) => fmtDate(r.date) },
            { header: "Course", cell: (r) => `${r.code} · ${r.course}` },
            { header: "Student", cell: (r) => `${r.student_name} (${r.student_code})` },
            { header: "Status", cell: (r) => <Badge status={r.status}>{r.status}</Badge> },
          ]}
        />
      </Card>

      <Modal open={markOpen} onClose={() => setMarkOpen(false)} title="Mark Course Attendance" description="Select course and date to record or update attendance." size="lg">
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-zinc-600 mb-1">Course *</label>
              <select value={markCourseId} onChange={(e) => setMarkCourseId(e.target.value)} className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-800">
                <option value="">Select course...</option>
                {(coursesApi.data ?? []).map((c) => (
                  <option key={c.id} value={c.id}>{c.code} · {c.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-600 mb-1">Date *</label>
              <input type="date" value={markDate} onChange={(e) => setMarkDate(e.target.value)} className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-800" />
            </div>
          </div>

          {markCourseId ? (
            loadingRoster ? (
              <div className="py-8 text-center text-sm text-zinc-500">Loading student roster...</div>
            ) : roster.length === 0 ? (
              <EmptyState title="No enrolled students" description="There are no students enrolled in this course yet." />
            ) : (
              <div>
                <div className="flex items-center justify-between mb-2">
                  <p className="text-xs font-medium text-zinc-500">Enrolled Students ({roster.length})</p>
                  <Button size="sm" variant="secondary" onClick={() => {
                    const allPresent = {};
                    roster.forEach((s) => { allPresent[s.student_id] = "present"; });
                    setStatuses(allPresent);
                  }}>
                    Mark All Present
                  </Button>
                </div>
                <div className="max-h-80 overflow-y-auto rounded-lg border border-zinc-200 divide-y divide-zinc-100">
                  {roster.map((s) => (
                    <div key={s.student_id} className="flex items-center justify-between px-4 py-2.5 text-sm">
                      <div>
                        <p className="font-medium text-zinc-900">{s.name}</p>
                        <p className="text-xs text-zinc-500">{s.student_code}</p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        {["present", "late", "absent"].map((st) => (
                          <button
                            key={st}
                            type="button"
                            onClick={() => setStatuses((stMap) => ({ ...stMap, [s.student_id]: st }))}
                            className={`rounded-md px-2.5 py-1 text-xs font-medium capitalize transition-colors ${
                              (statuses[s.student_id] || "present") === st
                                ? st === "present" ? "bg-emerald-600 text-white shadow-sm" : st === "late" ? "bg-amber-600 text-white shadow-sm" : "bg-red-600 text-white shadow-sm"
                                : "bg-zinc-100 text-zinc-600 hover:bg-zinc-200"
                            }`}
                          >
                            {st}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )
          ) : (
            <div className="py-8 text-center text-sm text-zinc-400">Please select a course to load the student roster.</div>
          )}

          <div className="mt-6 flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setMarkOpen(false)}>Cancel</Button>
            <Button disabled={!markCourseId || roster.length === 0} loading={saving} onClick={handleSave}>
              Save Attendance
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
