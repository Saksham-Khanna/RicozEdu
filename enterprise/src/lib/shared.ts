// Constants and helpers shared by the browser and the server.

export type Role = "super_admin" | "institution_admin" | "teacher" | "student" | "parent";

export const ROLE_LABELS: Record<Role, string> = {
  super_admin: "Super Admin",
  institution_admin: "Institution Admin",
  teacher: "Teacher",
  student: "Student",
  parent: "Parent",
};

export type SessionUser = {
  id: number;
  name: string;
  email: string;
  role: Role;
  institutionId: number | null;
  institutionName: string | null;
};

export function gradeFor(marks: number, total: number): string {
  const pct = total > 0 ? (marks / total) * 100 : 0;
  if (pct >= 90) return "A+";
  if (pct >= 80) return "A";
  if (pct >= 70) return "B+";
  if (pct >= 60) return "B";
  if (pct >= 50) return "C";
  if (pct >= 40) return "D";
  return "F";
}

export function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

export function fmtDate(v?: string | Date | null): string {
  if (!v) return "—";
  const d = typeof v === "string" ? new Date(v.length === 10 ? v + "T00:00:00" : v) : v;
  if (isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

export function timeAgo(v: string | Date): string {
  const d = new Date(v).getTime();
  const s = Math.max(1, Math.floor((Date.now() - d) / 1000));
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  if (s < 604800) return `${Math.floor(s / 86400)}d ago`;
  return fmtDate(new Date(v));
}
