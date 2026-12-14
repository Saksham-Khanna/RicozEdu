import { useState } from "react";
import { useParams, Link } from "react-router-dom";
import { GraduationCap, Mail, Phone, MapPin, Calendar, Shield, FileText, Printer, X, Download } from "lucide-react";
import { useApi } from "@/services/api";
import { Card, PageHeader, Badge, KV, EmptyState, ErrorState, Skeleton, Button } from "@/components/ui";
import { fmtDate } from "@/utils/shared";

export default function StudentDetailPage() {
  const { id } = useParams();
  const { data: s, loading, error, reload } = useApi(`/api/students/${id}`);
  const [reportModal, setReportModal] = useState(false);

  if (loading) return <Skeleton className="h-96" />;
  if (error || !s) return <ErrorState message={error ?? "Student not found"} onRetry={reload} />;

  return (
    <div>
      <PageHeader
        title={s.userId?.name ?? "Student Profile"}
        description={`Student Code: ${s.studentCode}`}
        actions={
          <div className="flex items-center gap-2">
            <Button onClick={() => setReportModal(true)}>
              <FileText className="h-4 w-4" /> Download Report Card
            </Button>
            <Badge status={s.status}>{s.status}</Badge>
          </div>
        }
      />
      <div className="grid gap-6 lg:grid-cols-3">
        <Card title="Personal Information" className="lg:col-span-1">
          <dl className="space-y-4 text-sm">
            <KV label="Email" value={s.userId?.email} />
            <KV label="Phone" value={s.userId?.phone} />
            <KV label="Department" value={s.departmentId?.name} />
            <KV label="Gender" value={s.gender} />
            <KV label="Date of Birth" value={fmtDate(s.dateOfBirth)} />
            <KV label="Admission Date" value={fmtDate(s.admissionDate)} />
            <KV label="Address" value={s.address} />
          </dl>
        </Card>
        <Card title="Guardian Information" className="lg:col-span-2">
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <KV label="Guardian Name" value={s.guardianName} />
            <KV label="Guardian Phone" value={s.guardianPhone} />
            <KV label="Guardian Email" value={s.guardianEmail} />
          </dl>
        </Card>
      </div>

      <ReportCardModal student={s} open={reportModal} onClose={() => setReportModal(false)} />
    </div>
  );
}

function ReportCardModal({ student, open, onClose }) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 print:p-0 print:bg-white print:static">
      <div className="max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-xl bg-white shadow-2xl print:max-h-none print:shadow-none print:w-full">
        {/* Top Action Bar - Hidden in print */}
        <div className="flex items-center justify-between border-b border-zinc-200 px-6 py-4 print:hidden">
          <div>
            <h3 className="text-base font-semibold text-zinc-900">Official Academic Report Card</h3>
            <p className="text-xs text-zinc-500">Preview institutional report card & transcript for {student.userId?.name}</p>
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
              <span className="font-semibold text-zinc-900">{student.userId?.name}</span>
            </div>
            <div>
              <span className="text-xs text-zinc-500 block">Student Code / ID</span>
              <span className="font-semibold text-zinc-900">{student.studentCode}</span>
            </div>
            <div>
              <span className="text-xs text-zinc-500 block">Department</span>
              <span className="font-semibold text-zinc-900">{student.departmentId?.name ?? "General"}</span>
            </div>
            <div>
              <span className="text-xs text-zinc-500 block">Academic Status</span>
              <span className="font-semibold text-zinc-900 capitalize">{student.status}</span>
            </div>
            <div>
              <span className="text-xs text-zinc-500 block">Email Address</span>
              <span className="font-medium text-zinc-800">{student.userId?.email}</span>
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
              <span className="text-xs text-zinc-500 block">Gender</span>
              <span className="font-medium text-zinc-800 capitalize">{student.gender || "—"}</span>
            </div>
          </div>

          {/* Academic Summary Cards */}
          <div className="grid grid-cols-2 gap-4 text-center">
            <div className="rounded-lg border border-zinc-200 p-3 bg-white">
              <p className="text-xs text-zinc-500">Student Profile</p>
              <p className="text-base font-semibold text-zinc-900 mt-1">Active Enrolment</p>
            </div>
            <div className="rounded-lg border border-zinc-200 p-3 bg-white">
              <p className="text-xs text-zinc-500">Institution Verification</p>
              <p className="text-base font-semibold text-brand-700 mt-1">Verified Record</p>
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
