import { Link, useLocation, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import {
  Bell,
  BookOpen,
  Building2,
  CalendarCheck,
  ChevronRight,
  ClipboardList,
  FileBarChart,
  FileText,
  FolderOpen,
  GraduationCap,
  Landmark,
  LayoutDashboard,
  LogOut,
  Menu,
  Network,
  Plus,
  Search,
  Settings,
  UserCircle,
  Users,
  UsersRound,
  X,
} from "lucide-react";
import { useAuth } from "@/context/auth-context";
import { useToast } from "@/components/feedback";
import { Avatar, cx } from "@/components/ui";
import { api, post } from "@/services/api";
import { ROLE_LABELS } from "@/utils/shared";

const dash = { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard };
const notif = { href: "/notifications", label: "Notifications", icon: Bell };

const NAV = {
  super_admin: [
    { items: [dash] },
    { title: "Platform", items: [{ href: "/institutions", label: "Institutions", icon: Landmark }, { href: "/reports", label: "Platform reports", icon: FileBarChart }] },
    { title: "Account", items: [notif] },
  ],
  institution_admin: [
    { items: [dash] },
    { title: "People", items: [{ href: "/students", label: "Students", icon: GraduationCap }, { href: "/teachers", label: "Teachers", icon: UsersRound }] },
    {
      title: "Academics",
      items: [
        { href: "/departments", label: "Departments", icon: Network },
        { href: "/courses", label: "Courses", icon: BookOpen },
        { href: "/attendance", label: "Attendance", icon: CalendarCheck },
        { href: "/exams", label: "Examinations", icon: FileText },
        { href: "/assignments", label: "Assignments", icon: ClipboardList },
        { href: "/materials", label: "Learning materials", icon: FolderOpen },
      ],
    },
    { title: "Insights", items: [{ href: "/reports", label: "Reports", icon: FileBarChart }] },
    { title: "Administration", items: [{ href: "/institution", label: "Institution", icon: Building2 }, notif] },
  ],
  teacher: [
    { items: [dash] },
    {
      title: "Teaching",
      items: [
        { href: "/courses", label: "My courses", icon: BookOpen },
        { href: "/students", label: "My students", icon: GraduationCap },
        { href: "/attendance", label: "Attendance", icon: CalendarCheck },
        { href: "/exams", label: "Examinations", icon: FileText },
        { href: "/assignments", label: "Assignments", icon: ClipboardList },
        { href: "/materials", label: "Learning materials", icon: FolderOpen },
      ],
    },
    { title: "Insights", items: [{ href: "/reports", label: "Reports", icon: FileBarChart }] },
    { title: "Account", items: [notif] },
  ],
  student: [
    { items: [dash] },
    {
      title: "Learning",
      items: [
        { href: "/courses", label: "My courses", icon: BookOpen },
        { href: "/assignments", label: "Assignments", icon: ClipboardList },
        { href: "/materials", label: "Learning materials", icon: FolderOpen },
        { href: "/exams", label: "Exams & results", icon: FileText },
        { href: "/attendance", label: "Attendance", icon: CalendarCheck },
      ],
    },
    { title: "Insights", items: [{ href: "/reports", label: "My performance", icon: FileBarChart }] },
    { title: "Account", items: [notif] },
  ],
  parent: [
    { items: [dash] },
    {
      title: "My children",
      items: [
        { href: "/students", label: "Linked students", icon: Users },
        { href: "/attendance", label: "Attendance", icon: CalendarCheck },
        { href: "/exams", label: "Exams & results", icon: FileText },
        { href: "/assignments", label: "Assignments", icon: ClipboardList },
      ],
    },
    { title: "Insights", items: [{ href: "/reports", label: "Progress reports", icon: FileBarChart }] },
    { title: "Account", items: [notif] },
  ],
};

const CRUMBS = {
  dashboard: "Dashboard",
  institutions: "Institutions",
  institution: "Institution",
  students: "Students",
  teachers: "Teachers",
  departments: "Departments",
  courses: "Courses",
  attendance: "Attendance",
  exams: "Examinations",
  assignments: "Assignments",
  materials: "Learning materials",
  reports: "Reports",
  notifications: "Notifications",
  profile: "Profile",
};

function Breadcrumbs() {
  const location = useLocation();
  const path = location.pathname;
  const parts = path.split("/").filter(Boolean);
  return (
    <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1 text-sm">
      <Link to="/dashboard" className="text-zinc-400 hover:text-zinc-600">
        RicozEdu
      </Link>
      {parts.map((p, i) => {
        const href = "/" + parts.slice(0, i + 1).join("/");
        const label = CRUMBS[p] ?? (/^\d+$/.test(p) || p.length > 15 ? "Details" : p);
        const last = i === parts.length - 1;
        return (
          <span key={href} className="flex items-center gap-1 truncate">
            <ChevronRight className="h-3.5 w-3.5 shrink-0 text-zinc-300" />
            {last ? <span className="truncate font-medium text-zinc-800">{label}</span> : <Link to={href} className="text-zinc-400 hover:text-zinc-600">{label}</Link>}
          </span>
        );
      })}
    </nav>
  );
}

export function Shell({ children }) {
  const user = useAuth();
  const location = useLocation();
  const path = location.pathname;
  const navigate = useNavigate();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [menu, setMenu] = useState(false);
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    setOpen(false);
    setMenu(false);
  }, [path]);

  useEffect(() => {
    let alive = true;
    const load = () =>
      api("/api/notifications?limit=1&unread=1")
        .then((r) => alive && setUnread(r.meta?.unread ?? 0))
        .catch(() => {});
    load();
    const t = setInterval(load, 60_000);
    return () => {
      alive = false;
      clearInterval(t);
    };
  }, [path]);

  async function logout() {
    try {
      await post("/api/auth/logout");
      navigate("/login");
    } catch {
      toast.error("Could not sign out. Please try again.");
    }
  }

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="flex h-14 items-center gap-2.5 border-b border-zinc-100 px-5">
        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand-700 text-white">
          <GraduationCap className="h-4 w-4" />
        </span>
        <span className="text-[15px] font-semibold tracking-tight text-zinc-900">
          Ricoz<span className="text-brand-700">Edu</span>
        </span>
      </div>
      {user.institutionName && (
        <div className="border-b border-zinc-100 px-5 py-3">
          <p className="text-[11px] uppercase tracking-wide text-zinc-400">Institution</p>
          <p className="truncate text-sm font-medium text-zinc-800">{user.institutionName}</p>
        </div>
      )}
      <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4" aria-label="Main">
        {(NAV[user.role] || []).map((g, gi) => (
          <div key={gi}>
            {g.title && <p className="mb-1.5 px-2 text-[11px] font-medium uppercase tracking-wide text-zinc-400">{g.title}</p>}
            <ul className="space-y-0.5">
              {g.items.map((it) => {
                const active = path === it.href || path.startsWith(it.href + "/");
                return (
                  <li key={it.href}>
                    <Link
                      to={it.href}
                      className={cx(
                        "flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm transition-colors",
                        active ? "bg-brand-50 font-medium text-brand-800" : "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900",
                      )}
                    >
                      <it.icon className={cx("h-4 w-4", active ? "text-brand-700" : "text-zinc-400")} />
                      {it.label}
                      {it.href === "/notifications" && unread > 0 && (
                        <span className="ml-auto rounded-full bg-brand-700 px-1.5 text-[10px] font-semibold leading-4 text-white">{unread}</span>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>
      <div className="border-t border-zinc-100 p-3">
        <Link to="/profile" className="flex items-center gap-2.5 rounded-lg p-2 hover:bg-zinc-100">
          <Avatar name={user.name} />
          <span className="min-w-0">
            <span className="block truncate text-sm font-medium text-zinc-800">{user.name}</span>
            <span className="block truncate text-xs text-zinc-500">{ROLE_LABELS[user.role]}</span>
          </span>
        </Link>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-zinc-200 bg-white lg:block">{sidebar}</aside>
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-zinc-900/40" onClick={() => setOpen(false)} />
          <aside className="animate-in absolute inset-y-0 left-0 w-72 bg-white shadow-xl">
            <button onClick={() => setOpen(false)} aria-label="Close menu" className="absolute right-3 top-3.5 rounded-md p-1 text-zinc-400 hover:bg-zinc-100">
              <X className="h-4 w-4" />
            </button>
            {sidebar}
          </aside>
        </div>
      )}
      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-zinc-200 bg-white/90 px-4 backdrop-blur sm:px-6">
          <button onClick={() => setOpen(true)} aria-label="Open menu" className="rounded-md p-1.5 text-zinc-500 hover:bg-zinc-100 lg:hidden">
            <Menu className="h-5 w-5" />
          </button>
          <div className="min-w-0 flex-1 flex items-center gap-4">
            <Breadcrumbs />
            <div className="hidden md:flex items-center relative max-w-xs w-full">
              <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-zinc-400 pointer-events-none" />
              <input
                type="text"
                placeholder="Search students, courses..."
                className="w-full rounded-lg border border-zinc-200 bg-zinc-50 pl-8 pr-3 py-1.5 text-xs text-zinc-800 placeholder:text-zinc-400 focus:bg-white focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100"
                onKeyDown={(e) => {
                  if (e.key === "Enter" && e.currentTarget.value.trim()) {
                    navigate(`/students?q=${encodeURIComponent(e.currentTarget.value.trim())}`);
                  }
                }}
              />
            </div>
          </div>
          <Link to="/students" title="Quick Add Student" className="hidden sm:inline-flex items-center gap-1.5 rounded-lg bg-brand-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-brand-800 shadow-sm transition-colors">
            <Plus className="h-3.5 w-3.5" /> Quick Add
          </Link>
          <Link to="/notifications" aria-label="Notifications" className="relative rounded-lg p-2 text-zinc-500 hover:bg-zinc-100">
            <Bell className="h-[18px] w-[18px]" />
            {unread > 0 && <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-brand-600 ring-2 ring-white" />}
          </Link>
          <div className="relative">
            <button onClick={() => setMenu((m) => !m)} aria-label="Account menu" className="flex items-center rounded-full ring-brand-200 hover:ring-4">
              <Avatar name={user.name} />
            </button>
            {menu && (
              <>
                <div className="fixed inset-0 z-10" onClick={() => setMenu(false)} />
                <div className="animate-in absolute right-0 z-20 mt-2 w-60 rounded-xl border border-zinc-200 bg-white p-1.5 shadow-lg">
                  <div className="px-3 py-2">
                    <p className="truncate text-sm font-medium text-zinc-800">{user.name}</p>
                    <p className="truncate text-xs text-zinc-500">{user.email}</p>
                  </div>
                  <div className="my-1 border-t border-zinc-100" />
                  <Link to="/profile" className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-zinc-700 hover:bg-zinc-50">
                    <UserCircle className="h-4 w-4 text-zinc-400" /> Profile & security
                  </Link>
                  {user.role === "institution_admin" && (
                    <Link to="/institution" className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-zinc-700 hover:bg-zinc-50">
                      <Settings className="h-4 w-4 text-zinc-400" /> Institution settings
                    </Link>
                  )}
                  <button onClick={logout} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-zinc-700 hover:bg-zinc-50">
                    <LogOut className="h-4 w-4 text-zinc-400" /> Sign out
                  </button>
                </div>
              </>
            )}
          </div>
        </header>
        <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">{children}</main>
      </div>
    </div>
  );
}
