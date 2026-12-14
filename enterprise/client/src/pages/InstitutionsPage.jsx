import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Plus, X } from "lucide-react";
import { useToast } from "@/components/feedback";
import { Badge, Button, Card, DataTable, EmptyState, FilterSelect, FormModal, PageHeader, Pagination, SearchInput, Toolbar } from "@/components/ui";
import { post, useList } from "@/services/api";
import { fmtDate } from "@/utils/shared";

const fields = [
  { name: "name", label: "Institution Name", required: true },
  { name: "code", label: "Institution Code (e.g. NBU)", required: true },
  { name: "type", label: "Type", type: "select", options: [{ value: "school", label: "School" }, { value: "college", label: "College" }, { value: "university", label: "University" }, { value: "institute", label: "Institute" }], required: true },
  { name: "email", label: "Email", type: "email" },
  { name: "phone", label: "Phone", type: "tel" },
  { name: "city", label: "City" },
  { name: "country", label: "Country" },
  { name: "plan", label: "Subscription Plan", type: "select", options: [{ value: "trial", label: "Trial" }, { value: "standard", label: "Standard" }, { value: "premium", label: "Premium" }], required: true },
  { name: "subscriptionEnds", label: "Subscription Ends", type: "date" },
];

export default function InstitutionsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const toast = useToast();
  const initialPlan = searchParams.get("plan") || "";
  const initialFilter = searchParams.get("filter") || "";

  const list = useList("/api/institutions", { plan: initialPlan, filter: initialFilter });
  const [create, setCreate] = useState(false);

  return (
    <div>
      <PageHeader title="Institutions" description="Platform-level multi-tenant institution management." actions={<Button onClick={() => setCreate(true)}><Plus className="h-4 w-4" /> Add institution</Button>} />
      <Card padded={false}>
        <Toolbar>
          <SearchInput value={list.search} onChange={list.setSearch} placeholder="Search name or code" />
          <FilterSelect value={list.filters.plan} onChange={(v) => list.setFilter("plan", v)} placeholder="All plans" options={[{ value: "trial", label: "Trial" }, { value: "standard", label: "Standard" }, { value: "premium", label: "Premium" }]} />
          <FilterSelect value={list.filters.filter} onChange={(v) => list.setFilter("filter", v)} placeholder="All subscriptions" options={[{ value: "expiring", label: "Expiring within 30 days" }]} />
          {(list.filters.plan || list.filters.filter) && (
            <Button variant="ghost" size="sm" onClick={() => { list.setFilter("plan", ""); list.setFilter("filter", ""); setSearchParams({}); }}>
              <X className="h-4 w-4 mr-1" /> Clear filters
            </Button>
          )}
        </Toolbar>
        <DataTable
          rows={list.rows}
          loading={list.loading}
          error={list.error}
          onRetry={list.reload}
          rowKey={(r) => r.id}
          empty={<EmptyState title="No institutions found" />}
          columns={[
            { header: "Institution", cell: (r) => <div><p className="font-medium text-zinc-900">{r.name}</p><p className="text-xs text-zinc-500">{r.code} · {r.city ?? ""}</p></div> },
            { header: "Type", cell: (r) => <Badge status={r.type}>{r.type}</Badge> },
            { header: "Plan", cell: (r) => <Badge status={r.plan}>{r.plan}</Badge> },
            { header: "Subscription Ends", cell: (r) => fmtDate(r.subscription_ends) },
            { header: "Status", cell: (r) => <Badge status={r.status}>{r.status}</Badge> },
          ]}
        />
        <Pagination meta={list.meta} onPage={list.setPage} />
      </Card>

      <FormModal open={create} onClose={() => setCreate(false)} title="Add institution" fields={fields} initial={{ type: "college", plan: "trial" }} submitLabel="Add institution" size="lg"
        onSubmit={async (v) => { await post("/api/institutions", v); setCreate(false); list.reload(); toast.success("Institution created"); }} />
    </div>
  );
}
