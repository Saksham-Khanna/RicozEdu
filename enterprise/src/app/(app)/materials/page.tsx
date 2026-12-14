"use client";

import { useState } from "react";
import { ExternalLink, FileText, FolderOpen, Link2, Plus, Trash2, Video, BookMarked } from "lucide-react";
import { useAuth } from "@/components/auth-context";
import { useConfirm, useToast } from "@/components/feedback";
import { Badge, Button, Card, EmptyState, ErrorState, FilterSelect, FormModal, PageHeader, Pagination, Skeleton, type FieldDef } from "@/components/ui";
import { del, post, useApi, useList } from "@/lib/api";
import { fmtDate } from "@/lib/shared";

/* eslint-disable @typescript-eslint/no-explicit-any */
const ICON: Record<string, any> = { document: FileText, video: Video, link: Link2, reading: BookMarked };

export default function MaterialsPage() {
  const user = useAuth();
  const toast = useToast();
  const confirm = useConfirm();
  const staff = user.role === "institution_admin" || user.role === "teacher";
  const list = useList<any>("/api/materials", { courseId: "" }, 12);
  const courses = useApi<any[]>("/api/courses?all=1");
  const [create, setCreate] = useState(false);
  const courseOpts = (courses.data ?? []).map((c) => ({ value: c.id, label: `${c.code} · ${c.name}` }));
  const fields: FieldDef[] = [
    { name: "courseId", label: "Course", type: "select", required: true, options: courseOpts, full: true },
    { name: "title", label: "Title", required: true, full: true },
    { name: "kind", label: "Type", type: "select", required: true, options: [{ value: "document", label: "Document" }, { value: "video", label: "Video" }, { value: "link", label: "Web link" }, { value: "reading", label: "Reading" }] },
    { name: "url", label: "Resource URL", type: "url", required: true, placeholder: "https://…" },
    { name: "description", label: "Description", type: "textarea" },
  ];

  return (
    <div>
      <PageHeader title="Learning materials" description="Course resources shared by your teachers." actions={staff && <Button onClick={() => setCreate(true)}><Plus className="h-4 w-4" /> Add material</Button>} />
      <div className="mb-4"><FilterSelect value={list.filters.courseId} onChange={(v) => list.setFilter("courseId", v)} placeholder="All courses" options={courseOpts} /></div>
      {list.error ? <Card><ErrorState message={list.error} onRetry={list.reload} /></Card> : list.loading ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-32" />)}</div>
      ) : list.rows.length === 0 ? (
        <Card><EmptyState title="No materials yet" icon={<FolderOpen className="h-5 w-5" />} description={staff ? "Share handbooks, lectures and readings with your students." : "Your teachers have not shared any materials yet."} action={staff ? <Button onClick={() => setCreate(true)}>Add material</Button> : undefined} /></Card>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {list.rows.map((m) => {
              const Icon = ICON[m.kind] ?? FileText;
              return (
                <div key={m.id} className="flex flex-col rounded-xl border border-zinc-200 bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
                  <div className="flex items-start gap-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-700"><Icon className="h-4 w-4" /></span>
                    <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium text-zinc-900">{m.title}</p><p className="text-xs text-zinc-500">{m.courseCode} · {fmtDate(m.createdAt)}</p></div>
                    <Badge>{m.kind}</Badge>
                  </div>
                  {m.description && <p className="mt-3 line-clamp-2 text-sm text-zinc-600">{m.description}</p>}
                  <div className="mt-auto flex items-center justify-between pt-4">
                    <a href={m.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-700 hover:underline"><ExternalLink className="h-3.5 w-3.5" /> Open</a>
                    {staff && <Button size="sm" variant="ghost" aria-label="Delete" onClick={async () => {
                      if (!(await confirm({ title: "Delete material?", message: m.title, confirmLabel: "Delete", danger: true }))) return;
                      try { await del(`/api/materials/${m.id}`); toast.success("Material deleted"); list.reload(); } catch (e) { toast.error((e as Error).message); }
                    }}><Trash2 className="h-4 w-4 text-red-500" /></Button>}
                  </div>
                </div>
              );
            })}
          </div>
          <div className="mt-4 overflow-hidden rounded-xl border border-zinc-200 bg-white"><Pagination meta={list.meta} onPage={list.setPage} /></div>
        </>
      )}
      <FormModal open={create} onClose={() => setCreate(false)} title="Add learning material" fields={fields} initial={{ kind: "document" }} submitLabel="Add material"
        onSubmit={async (v) => { await post("/api/materials", v); setCreate(false); list.reload(); toast.success("Material added and students notified"); }} />
    </div>
  );
}
