import { useState } from "react";
import { Plus, Trash2, Download } from "lucide-react";
import { useAuth } from "@/context/auth-context";
import { useToast } from "@/components/feedback";
import { Badge, Button, Card, DataTable, EmptyState, FormModal, PageHeader, Pagination, SearchInput, Toolbar } from "@/components/ui";
import { del, post, useApi, useList } from "@/services/api";

const KINDS = [
  { value: "document", label: "Document" },
  { value: "video", label: "Video" },
  { value: "link", label: "Link" },
  { value: "reading", label: "Reading" },
];

function materialFields(courses) {
  return [
    { name: "courseId", label: "Course", type: "select", options: courses, required: true },
    { name: "title", label: "Title", required: true },
    { name: "kind", label: "Kind", type: "select", options: KINDS, required: true },
    { name: "url", label: "URL", type: "url", required: true },
    { name: "description", label: "Description", type: "textarea", full: true },
  ];
}

export default function MaterialsPage() {
  const user = useAuth();
  const toast = useToast();
  const canUpload = user.role === "institution_admin" || user.role === "teacher";
  const list = useList("/api/materials");
  const courses = useApi(canUpload ? "/api/courses?all=1" : null);
  const [create, setCreate] = useState(false);

  const courseOpts = (courses.data ?? []).map((c) => ({ value: c.id, label: `${c.code} · ${c.name}` }));

  return (
    <div>
      <PageHeader
        title="Learning Materials"
        description="Access lecture notes, recordings, handbooks and resources."
        actions={canUpload && <Button onClick={() => setCreate(true)}><Plus className="h-4 w-4" /> Upload material</Button>}
      />
      <Card padded={false}>
        <Toolbar>
          <SearchInput value={list.search} onChange={list.setSearch} placeholder="Search title" />
        </Toolbar>
        <DataTable
          rows={list.rows}
          loading={list.loading}
          error={list.error}
          onRetry={list.reload}
          rowKey={(r) => r.id}
          empty={<EmptyState title="No materials found" />}
          columns={[
            { header: "Title", cell: (r) => <div><a href={r.url} target="_blank" rel="noreferrer" className="font-medium text-zinc-900 hover:text-brand-700 underline">{r.title}</a><p className="text-xs text-zinc-500">{r.code} · {r.course}</p></div> },
            { header: "Kind", cell: (r) => <Badge status={r.kind}>{r.kind}</Badge> },
            { header: "Description", cell: (r) => r.description ?? "—", hideOnMobile: true },
            ...(canUpload ? [{
              header: "",
              className: "text-right",
              cell: (r) => (
                <Button size="sm" variant="ghost" onClick={async () => { await del(`/api/materials/${r.id}`); toast.success("Material deleted"); list.reload(); }}>
                  <Trash2 className="h-4 w-4 text-red-500" />
                </Button>
              ),
            }] : []),
          ]}
        />
        <Pagination meta={list.meta} onPage={list.setPage} />
      </Card>

      <FormModal open={create} onClose={() => setCreate(false)} title="Upload material" fields={materialFields(courseOpts)} initial={{ kind: "document" }} submitLabel="Upload" size="lg"
        onSubmit={async (v) => { await post("/api/materials", v); setCreate(false); list.reload(); toast.success("Material uploaded"); }} />
    </div>
  );
}
