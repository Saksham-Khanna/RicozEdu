import { useState } from "react";
import { FileText, Printer, Download, CalendarCheck } from "lucide-react";
import { useToast } from "@/components/feedback";
import { Button, Card, DataTable, EmptyState, ErrorState, Modal, PageHeader, Select, Stat, Skeleton, Badge, Input } from "@/components/ui";
import { api, useApi } from "@/services/api";
import { fmtDate, datePresets } from "@/utils/shared";

export default function ReportsPage() {
  const toast = useToast();
  const { data, loading, error, reload } = useApi("/api/reports");

  const [cardModal, setCardModal] = useState(false);
  const [selStudent, setSelStudent] = useState("");
  const [exams, setExams] = useState([]);
  const [selExam, setSelExam] = useState("");
  const [reportCardData, setReportCardData] = useState(null);
  const [loadingCard, setLoadingCard] = useState(false);

  const [attModal, setAttModal] = useState(false);
  const [attStudent, setAttStudent] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [attReportData, setAttReportData] = useState(null);
  const [loadingAtt, setLoadingAtt] = useState(false);

  if (loading) return <Skeleton className="h-96" />;
  if (error || !data) return <ErrorState message={error ?? "Failed to load reports"} onRetry={reload} />;

  const s = data.summary;
  const students = data.students || [];

  async function handleSelectStudentForCard(studentId) {
    setSelStudent(studentId);
    setSelExam("");
    setExams([]);
    if (!studentId) return;
    try {
      const res = await api(`/api/exams?limit=50`);
      setExams(res.data || []);
    } catch (e) {
      toast.error(e.message);
    }
  }

  async function loadReportCard() {
    if (!selStudent || !selExam) return;
    setLoadingCard(true);
    try {
      const res = await api(`/api/reports/report-card?studentId=${selStudent}&examId=${selExam}`);
      setReportCardData(res.data);
    } catch (e) {
      toast.error(e.message);
      setReportCardData(null);
    }
    setLoadingCard(false);
  }

  async function loadAttendanceReport() {
    if (!attStudent) return;
    setLoadingAtt(true);
    try {
      let url = `/api/reports/attendance-report?studentId=${attStudent}`;
      if (startDate && endDate) url += `&startDate=${startDate}&endDate=${endDate}`;
      const res = await api(url);
      setAttReportData(res.data);
    } catch (e) {
      toast.error(e.message);
      setAttReportData(null);
    }
    setLoadingAtt(false);
  }

  return (
    <div>
      <PageHeader
        title="Reports & Analytics"
        description="Institution-wide metrics, downloadable student report cards, and attendance transcripts."
        actions={
          <div className="flex gap-2">
            <Button variant="secondary" onClick={() => setCardModal(true)}>
              <FileText className="h-4 w-4" /> Student Report Card
            </Button>
            <Button variant="secondary" onClick={() => setAttModal(true)}>
              <CalendarCheck className="h-4 w-4" /> Attendance Report
            </Button>
          </div>
        }
      />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Total Students" value={s.students} />
        <Stat label="Total Teachers" value={s.teachers} />
        <Stat label="Total Courses" value={s.courses} />
        <Stat label="Attendance Rate" value={`${s.attendanceRate}%`} />
      </div>

      {/* Report Card Modal */}
      <Modal open={cardModal} onClose={() => setCardModal(false)} title="Generate Student Report Card PDF" description="Select a student and a published examination to generate an official report card." size="xl">
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-zinc-600 mb-1">Select Student *</label>
              <select value={selStudent} onChange={(e) => handleSelectStudentForCard(e.target.value)} className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-800">
                <option value="">Choose student...</option>
                {students.map((st) => (
                  <option key={st.id} value={st.id}>{st.name} ({st.student_code})</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-600 mb-1">Select Published Examination *</label>
              <select value={selExam} onChange={(e) => setSelExam(e.target.value)} disabled={!selStudent} className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-800 disabled:bg-zinc-50">
                <option value="">Choose exam...</option>
                {exams.map((ex) => (
                  <option key={ex.id} value={ex.id}>{ex.title} ({ex.code})</option>
                ))}
              </select>
            </div>
          </div>
          <div className="flex justify-end">
            <Button disabled={!selStudent || !selExam} loading={loadingCard} onClick={loadReportCard}>
              Load Report Card
            </Button>
          </div>

          {reportCardData && (
            <div id="printable-report-card" className="mt-6 rounded-xl border border-zinc-200 bg-white p-8 shadow-sm print:border-none print:shadow-none">
              <div className="border-b-2 border-[#771f3b] pb-4 flex justify-between items-start">
                <div>
                  <h2 className="text-xl font-bold text-[#771f3b]">{reportCardData.institution.name}</h2>
                  <p className="text-xs text-zinc-500">{reportCardData.institution.address} · {reportCardData.institution.email}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-semibold text-zinc-800">OFFICIAL REPORT CARD</p>
                  <p className="text-xs text-zinc-400">Generated: {fmtDate(reportCardData.generatedAt)}</p>
                </div>
              </div>

              <div className="my-6 grid grid-cols-2 gap-4 text-sm bg-zinc-50 p-4 rounded-lg">
                <div>
                  <p><strong className="text-zinc-600">Student Name:</strong> {reportCardData.student.name}</p>
                  <p><strong className="text-zinc-600">Student Code:</strong> {reportCardData.student.code}</p>
                  <p><strong className="text-zinc-600">Department:</strong> {reportCardData.student.department || "—"}</p>
                </div>
                <div>
                  <p><strong className="text-zinc-600">Examination:</strong> {reportCardData.examination.title}</p>
                  <p><strong className="text-zinc-600">Course:</strong> {reportCardData.examination.courseName} ({reportCardData.examination.courseCode})</p>
                  <p><strong className="text-zinc-600">Exam Date:</strong> {fmtDate(reportCardData.examination.date)}</p>
                </div>
              </div>

              <table className="w-full text-left text-sm mb-6 border-collapse">
                <thead>
                  <tr className="border-b border-zinc-200 text-xs font-semibold uppercase text-zinc-500 bg-zinc-100">
                    <th className="p-3">Subject / Assessment</th>
                    <th className="p-3 text-right">Marks Obtained</th>
                    <th className="p-3 text-right">Total Marks</th>
                    <th className="p-3 text-center">Grade</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  <tr>
                    <td className="p-3 font-medium text-zinc-800">{reportCardData.examination.title}</td>
                    <td className="p-3 text-right font-semibold text-zinc-900">{reportCardData.result.marks}</td>
                    <td className="p-3 text-right text-zinc-600">{reportCardData.result.totalMarks}</td>
                    <td className="p-3 text-center"><Badge status={reportCardData.result.grade}>{reportCardData.result.grade}</Badge></td>
                  </tr>
                </tbody>
              </table>

              <div className="bg-[#fbf3f5] p-4 rounded-lg flex justify-between items-center mb-8">
                <div>
                  <p className="text-xs text-zinc-500">Overall Percentage</p>
                  <p className="text-2xl font-bold text-[#771f3b]">{reportCardData.result.percentage}%</p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-zinc-500">Teacher Remarks</p>
                  <p className="text-sm font-medium text-zinc-800">{reportCardData.result.remarks || "Satisfactory academic progress."}</p>
                </div>
              </div>

              <div className="flex justify-between items-end pt-8 border-t border-zinc-200 text-xs text-zinc-500">
                <div>
                  <p className="font-semibold text-zinc-800">RicozEdu Enterprise Education Management</p>
                  <p>This is a computer-generated official academic document.</p>
                </div>
                <div className="text-center">
                  <div className="h-10 border-b border-zinc-400 w-40 mb-1" />
                  <p>Authorized Signature</p>
                </div>
              </div>

              <div className="mt-6 flex justify-end gap-2 print:hidden">
                <Button variant="secondary" onClick={() => window.print()}>
                  <Printer className="h-4 w-4" /> Print / Save PDF
                </Button>
              </div>
            </div>
          )}
        </div>
      </Modal>

      {/* Attendance Report Modal */}
      <Modal open={attModal} onClose={() => setAttModal(false)} title="Generate Attendance Report PDF" description="Select a student and optional date range for attendance transcripts." size="xl">
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-zinc-600 mb-1">Select Student *</label>
              <select value={attStudent} onChange={(e) => setAttStudent(e.target.value)} className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-800">
                <option value="">Choose student...</option>
                {students.map((st) => (
                  <option key={st.id} value={st.id}>{st.name} ({st.student_code})</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-600 mb-1">Start Date</label>
              <Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-600 mb-1">End Date</label>
              <Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
              <div className="mt-1.5 flex items-center gap-2 text-xs">
                <button type="button" onClick={() => { const p = datePresets(); setStartDate(p.today); setEndDate(p.today); }} className="text-brand-700 hover:underline">Today</button>
                <span className="text-zinc-300">|</span>
                <button type="button" onClick={() => { const p = datePresets(); setStartDate(p.weekStart); setEndDate(p.today); }} className="text-brand-700 hover:underline">This Week</button>
                <span className="text-zinc-300">|</span>
                <button type="button" onClick={() => { const p = datePresets(); setStartDate(p.monthStart); setEndDate(p.today); }} className="text-brand-700 hover:underline">This Month</button>
              </div>
            </div>
          </div>
          <div className="flex justify-end">
            <Button disabled={!attStudent} loading={loadingAtt} onClick={loadAttendanceReport}>
              Load Attendance Report
            </Button>
          </div>

          {attReportData && (
            <div id="printable-attendance-report" className="mt-6 rounded-xl border border-zinc-200 bg-white p-8 shadow-sm print:border-none print:shadow-none">
              <div className="border-b-2 border-[#771f3b] pb-4 flex justify-between items-start">
                <div>
                  <h2 className="text-xl font-bold text-[#771f3b]">{attReportData.institution.name}</h2>
                  <p className="text-xs text-zinc-500">Official Attendance Transcript & Summary</p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-semibold text-zinc-800">ATTENDANCE REPORT</p>
                  <p className="text-xs text-zinc-400">Generated: {fmtDate(attReportData.generatedAt)}</p>
                </div>
              </div>

              <div className="my-6 grid grid-cols-2 gap-4 text-sm bg-zinc-50 p-4 rounded-lg">
                <div>
                  <p><strong className="text-zinc-600">Student Name:</strong> {attReportData.student.name}</p>
                  <p><strong className="text-zinc-600">Student Code:</strong> {attReportData.student.code}</p>
                </div>
                <div>
                  <p><strong className="text-zinc-600">Total Sessions:</strong> {attReportData.summary.total}</p>
                  <p><strong className="text-zinc-600">Attendance Rate:</strong> {attReportData.summary.percentage != null ? `${attReportData.summary.percentage}%` : "—"}</p>
                </div>
              </div>

              <div className="grid grid-cols-4 gap-3 mb-6 text-center">
                <div className="rounded-lg bg-emerald-50 p-3"><p className="text-xs text-emerald-600 font-medium">Present</p><p className="text-xl font-bold text-emerald-700">{attReportData.summary.present}</p></div>
                <div className="rounded-lg bg-amber-50 p-3"><p className="text-xs text-amber-600 font-medium">Late</p><p className="text-xl font-bold text-amber-700">{attReportData.summary.late}</p></div>
                <div className="rounded-lg bg-red-50 p-3"><p className="text-xs text-red-600 font-medium">Absent</p><p className="text-xl font-bold text-red-700">{attReportData.summary.absent}</p></div>
                <div className="rounded-lg bg-zinc-100 p-3"><p className="text-xs text-zinc-600 font-medium">Threshold</p><p className="text-xl font-bold text-zinc-800">{attReportData.summary.threshold}%</p></div>
              </div>

              <DataTable
                rows={attReportData.history}
                rowKey={(r) => r.id}
                empty={<EmptyState title="No attendance records in date range" />}
                columns={[
                  { header: "Date", cell: (r) => fmtDate(r.date) },
                  { header: "Course", cell: (r) => `${r.code} · ${r.course}` },
                  { header: "Status", cell: (r) => <Badge status={r.status}>{r.status}</Badge> },
                  { header: "Remarks", cell: (r) => r.remarks || "—" },
                ]}
              />

              <div className="mt-6 flex justify-end gap-2 print:hidden">
                <Button variant="secondary" onClick={() => window.print()}>
                  <Printer className="h-4 w-4" /> Print / Save PDF
                </Button>
              </div>
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
}
