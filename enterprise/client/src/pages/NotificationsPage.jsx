import { Link } from "react-router-dom";
import { CheckCheck } from "lucide-react";
import { useToast } from "@/components/feedback";
import { Badge, Button, Card, DataTable, EmptyState, PageHeader, Pagination } from "@/components/ui";
import { post, useList } from "@/services/api";
import { fmtDate } from "@/utils/shared";

export default function NotificationsPage() {
  const toast = useToast();
  const list = useList("/api/notifications");

  async function markAll() {
    try {
      await post("/api/notifications/all/read");
      list.reload();
      toast.success("All notifications marked as read");
    } catch (e) {
      toast.error(e.message);
    }
  }

  return (
    <div>
      <PageHeader
        title="Notifications"
        description="Platform announcements, attendance alerts and assignment reminders."
        actions={<Button variant="secondary" onClick={markAll}><CheckCheck className="h-4 w-4" /> Mark all as read</Button>}
      />
      <Card padded={false}>
        <DataTable
          rows={list.rows}
          loading={list.loading}
          error={list.error}
          onRetry={list.reload}
          rowKey={(r) => r.id}
          empty={<EmptyState title="No notifications" />}
          columns={[
            {
              header: "Notification",
              cell: (r) => (
                <div>
                  <p className={`font-medium ${!r.read_at ? "text-zinc-900 font-semibold" : "text-zinc-700"}`}>{r.title}</p>
                  <p className="text-xs text-zinc-500">{r.message}</p>
                  {r.link && (
                    <Link to={r.link} className="mt-1 inline-block text-xs font-medium text-brand-700 hover:underline">
                      View details →
                    </Link>
                  )}
                </div>
              ),
            },
            { header: "Type", cell: (r) => <Badge status={r.type}>{r.type}</Badge> },
            { header: "Date", cell: (r) => fmtDate(r.created_at) },
            {
              header: "",
              className: "text-right",
              cell: (r) =>
                !r.read_at && (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={async () => {
                      await post(`/api/notifications/${r.id}/read`);
                      list.reload();
                    }}
                  >
                    Mark read
                  </Button>
                ),
            },
          ]}
        />
        <Pagination meta={list.meta} onPage={list.setPage} />
      </Card>
    </div>
  );
}
