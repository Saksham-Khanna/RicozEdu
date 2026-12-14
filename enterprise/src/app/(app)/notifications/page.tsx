"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Bell, CalendarCheck, CheckCheck, ClipboardList, FileText, Megaphone, Megaphone as Announce, Settings } from "lucide-react";
import { useAuth } from "@/components/auth-context";
import { useToast } from "@/components/feedback";
import { Button, Card, EmptyState, ErrorState, FilterSelect, FormModal, PageHeader, Pagination, Skeleton, cx } from "@/components/ui";
import { patch, post, useApi, useList } from "@/lib/api";
import { timeAgo } from "@/lib/shared";

/* eslint-disable @typescript-eslint/no-explicit-any */
const ICONS: Record<string, any> = { system: Settings, assignment: ClipboardList, attendance: CalendarCheck, exam: FileText, announcement: Megaphone };
const LABEL: Record<string, string> = { system: "System", assignment: "Assignments", attendance: "Attendance", exam: "Examinations", announcement: "Announcements" };

export default function NotificationsPage() {
  const user = useAuth();
  const router = useRouter();
  const toast = useToast();
  const list = useList<any>("/api/notifications", { type: "", unread: "" }, 15);
  const canPost = user.role === "institution_admin" || user.role === "teacher";
  const courses = useApi<any[]>(canPost ? "/api/courses?all=1" : null);
  const [compose, setCompose] = useState(false);
  const changed = () => window.dispatchEvent(new Event("notifications:changed"));

  async function open(n: any) {
    if (!n.readAt) { await patch("/api/notifications", { ids: [n.id] }).catch(() => {}); changed(); list.reload(); }
    if (n.link) router.push(n.link);
  }

  const audience = user.role === "teacher"
    ? [{ value: "course", label: "Students of a course" }]
    : [{ value: "all", label: "Everyone in the institution" }, { value: "students", label: "All students" }, { value: "teachers", label: "All teachers" }, { value: "parents", label: "All parents" }, { value: "course", label: "Students of a course" }];

  return (
    <div>
      <PageHeader title="Notifications" description={`${list.meta?.unread ?? 0} unread`}
        actions={<>
          <Button variant="secondary" disabled={!list.meta?.unread} onClick={async () => { await patch("/api/notifications", { all: true }); changed(); list.reload(); toast.success("All notifications marked as read"); }}><CheckCheck className="h-4 w-4" /> Mark all read</Button>
          {canPost && <Button onClick={() => setCompose(true)}><Announce className="h-4 w-4" /> New announcement</Button>}
        </>} />
      <div className="mb-4 flex flex-wrap gap-2">
        <FilterSelect value={list.filters.type} onChange={(v) => list.setFilter("type", v)} placeholder="All types" options={Object.entries(LABEL).map(([value, label]) => ({ value, label }))} />
        <FilterSelect value={list.filters.unread} onChange={(v) => list.setFilter("unread", v)} placeholder="Read & unread" options={[{ value: "1", label: "Unread only" }]} />
      </div>
      <Card padded={false}>
        {list.error ? <ErrorState message={list.error} onRetry={list.reload} /> : list.loading ? <div className="space-y-3 p-5">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-12" />)}</div> : list.rows.length === 0 ? <EmptyState title="You're all caught up" description="New alerts about assignments, attendance and exams will show up here." icon={<Bell className="h-5 w-5" />} /> : (
          <ul className="divide-y divide-zinc-100">
            {list.rows.map((n) => {
              const Icon = ICONS[n.type] ?? Bell;
              return (
                <li key={n.id}>
                  <button onClick={() => open(n)} className={cx("flex w-full items-start gap-3 px-5 py-3.5 text-left transition-colors hover:bg-zinc-50", !n.readAt && "bg-brand-50/40")}>
                    <span className={cx("mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg", n.readAt ? "bg-zinc-100 text-zinc-500" : "bg-brand-100 text-brand-700")}><Icon className="h-4 w-4" /></span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2"><span className="text-sm font-medium text-zinc-900">{n.title}</span>{!n.readAt && <span className="h-1.5 w-1.5 rounded-full bg-brand-600" />}</span>
                      <span className="mt-0.5 block text-sm text-zinc-600">{n.message}</span>
                      <span className="mt-1 block text-xs text-zinc-400">{LABEL[n.type] ?? n.type} · {timeAgo(n.createdAt)}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
        <Pagination meta={list.meta} onPage={list.setPage} />
      </Card>
      <FormModal open={compose} onClose={() => setCompose(false)} title="New announcement" description="Delivered as a notification to the selected audience." submitLabel="Send announcement"
        fields={[
          { name: "title", label: "Title", required: true, full: true },
          { name: "audience", label: "Audience", type: "select", required: true, options: audience },
          { name: "courseId", label: "Course (if audience is a course)", type: "select", options: (courses.data ?? []).map((c) => ({ value: c.id, label: `${c.code} · ${c.name}` })) },
          { name: "message", label: "Message", type: "textarea", required: true },
        ]} initial={{ audience: user.role === "teacher" ? "course" : "all" }}
        onSubmit={async (v) => { await post("/api/notifications", v); setCompose(false); toast.success("Announcement sent"); changed(); list.reload(); }} />
    </div>
  );
}
