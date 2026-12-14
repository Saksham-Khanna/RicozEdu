import { useState } from "react";
import { useAuth } from "@/context/auth-context";
import { useToast } from "@/components/feedback";
import { Button, Card, DataTable, EmptyState, FormModal, PageHeader, KV, Skeleton, ErrorState, Badge } from "@/components/ui";
import { api, post, put, useApi } from "@/services/api";
import { fmtDate } from "@/utils/shared";

export default function InstitutionPage() {
  const user = useAuth();
  const toast = useToast();
  const instId = user.institutionId;
  const { data: inst, loading, error, reload } = useApi(instId ? `/api/institutions/${instId}` : null);
  const adminsApi = useApi(instId ? `/api/institutions/${instId}/admins` : null);

  const [edit, setEdit] = useState(false);
  const [addAdmin, setAddAdmin] = useState(false);

  if (loading) return <Skeleton className="h-96" />;
  if (error || !inst) return <ErrorState message={error ?? "Institution profile not found"} onRetry={reload} />;

  return (
    <div>
      <PageHeader title="Institution Settings & Common Core" description="Configure institution type, flexible academic modules, subscription billing cycle, and administrators." />
      <div className="space-y-6">
        <Card title="Institution Configuration" action={<Button variant="secondary" onClick={() => setEdit(true)}>Edit settings</Button>}>
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <KV label="Institution Name" value={inst.name} />
            <KV label="Institution Code" value={inst.code} />
            <KV label="Institution Type" value={<Badge status={inst.type}>{inst.type}</Badge>} />
            <KV label="Billing Cycle" value={<Badge status={inst.billingCycle}>{inst.billingCycle}</Badge>} />
            <KV label="Email" value={inst.email} />
            <KV label="Phone" value={inst.phone} />
            <KV label="Website" value={inst.website} />
            <KV label="City / Country" value={`${inst.city ?? ""}, ${inst.country ?? ""}`} />
            <KV label="Subscription Plan" value={inst.plan} />
            <KV label="Subscription Ends" value={fmtDate(inst.subscriptionEnds)} />
          </dl>
        </Card>

        <Card title="Enabled Academic Modules">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {Object.entries(inst.enabledModules || {}).map(([mod, enabled]) => (
              <div key={mod} className="rounded-lg border border-zinc-200 p-3 text-center">
                <p className="text-xs uppercase tracking-wide text-zinc-500 font-medium">{mod}</p>
                <div className="mt-2">
                  <Badge status={enabled ? "active" : "suspended"}>{enabled ? "Enabled" : "Disabled"}</Badge>
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card title="Administrators" action={<Button size="sm" onClick={() => setAddAdmin(true)}>Add admin</Button>} padded={false}>
          <DataTable
            rows={adminsApi.data ?? []}
            rowKey={(r) => r._id}
            empty={<EmptyState title="No administrators found" />}
            columns={[
              { header: "Name", cell: (r) => <span className="font-medium text-zinc-900">{r.name}</span> },
              { header: "Email", cell: (r) => r.email },
              { header: "Phone", cell: (r) => r.phone ?? "—" },
              { header: "Status", cell: (r) => <span className="capitalize">{r.status}</span> },
            ]}
          />
        </Card>
      </div>

      {edit && (
        <FormModal open onClose={() => setEdit(false)} title="Edit Institution Configuration" fields={[
          { name: "name", label: "Name", required: true },
          { name: "type", label: "Institution Type", type: "select", options: [{ value: "school", label: "School" }, { value: "college", label: "College" }, { value: "university", label: "University" }, { value: "institute", label: "Institute" }], required: true },
          { name: "billingCycle", label: "Billing Cycle", type: "select", options: [{ value: "monthly", label: "Monthly" }, { value: "yearly", label: "Yearly" }], required: true },
          { name: "email", label: "Email", type: "email" },
          { name: "phone", label: "Phone", type: "tel" },
          { name: "website", label: "Website", type: "url" },
          { name: "city", label: "City" },
          { name: "country", label: "Country" },
        ]} initial={inst} submitLabel="Save changes" size="lg"
          onSubmit={async (v) => { await put(`/api/institutions/${instId}`, v); setEdit(false); reload(); toast.success("Settings updated"); }} />
      )}

      {addAdmin && (
        <FormModal open onClose={() => setAddAdmin(false)} title="Add Institution Admin" fields={[{ name: "name", label: "Full Name", required: true }, { name: "email", label: "Email", type: "email", required: true }, { name: "password", label: "Password", type: "password", required: true }, { name: "phone", label: "Phone", type: "tel" }]} submitLabel="Create admin"
          onSubmit={async (v) => { await post(`/api/institutions/${instId}/admins`, v); setAddAdmin(false); adminsApi.reload(); toast.success("Admin created"); }} />
      )}
    </div>
  );
}
