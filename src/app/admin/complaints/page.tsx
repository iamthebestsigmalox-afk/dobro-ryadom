import Link from "next/link";
import { Flag } from "lucide-react";
import { adminHandleComplaint } from "@/actions/admin";
import { formatDateTime } from "@/lib/format";
import { getI18n } from "@/lib/i18n/server";
import { localized } from "@/lib/content-i18n";
import { createClient } from "@/lib/supabase/server";
import { EmptyState } from "@/components/ui/empty-state";
import { StatusBadge } from "@/components/ui/status-badge";
import { AdminButton, AdminReasonForm, BlockCheckbox } from "@/components/admin/admin-forms";
import { FilterChips } from "@/components/admin/filter-chips";
import { PageHeader } from "@/components/dashboard/page-header";

const STATUSES = ["active", "resolved", "dismissed", "all"] as const;

export default async function AdminComplaints({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const sp = await searchParams;
  const status = (STATUSES as readonly string[]).includes(sp.status ?? "") ? sp.status! : "active";
  const { t, locale } = await getI18n();
  const supabase = await createClient();
  let query = supabase
    .from("complaints")
    .select("*, product:products(id, title, status), organization:organizations(name), reporter:profiles!complaints_reporter_id_fkey(full_name, email, role)")
    .order("created_at", { ascending: false })
    .limit(100);
  if (status === "active") query = query.in("status", ["open", "in_review"]);
  else if (status !== "all") query = query.eq("status", status as never);
  const { data: complaints, error } = await query;
  if (error) console.error(error.message);

  return (
    <>
      <PageHeader title={t.admin.complaints} />
      <FilterChips
        active={status}
        items={STATUSES.map((s) => ({
          key: s,
          label: s === "active" ? `${t.complaintStatus.open} / ${t.complaintStatus.in_review}` : s === "all" ? t.common.all : t.complaintStatus[s],
          href: `/admin/complaints?status=${s}`,
        }))}
      />
      {!complaints?.length ? (
        <EmptyState icon={<Flag className="size-6" />} title={t.admin.emptyQueue} />
      ) : (
        <ul className="space-y-4">
          {complaints.map((c) => {
            const reporter = c.reporter as { full_name: string; email: string | null; role: string } | null;
            return (
              <li key={c.id} className="rounded-2xl border border-line bg-surface p-5 shadow-soft">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="font-bold text-fg">{t.complaintReasons[c.reason]}</p>
                    <p className="text-sm text-muted">
                      {t.admin.complaintTarget}:{" "}
                      {c.product ? (
                        <Link href={`/catalog/${c.product.id}`} className="font-medium text-accent-text hover:underline">
                          {localized(c.product.title, locale)}
                        </Link>
                      ) : null}{" "}
                      · {localized(c.organization?.name, locale)}
                      {c.product ? (
                        <>
                          {" "}
                          · <StatusBadge kind="product" status={c.product.status} t={t} />
                        </>
                      ) : null}
                    </p>
                  </div>
                  <StatusBadge kind="complaint" status={c.status} t={t} />
                </div>
                <p className="mt-3 rounded-xl bg-surface-2 px-3 py-2 text-sm text-fg">{c.details}</p>
                <p className="mt-2 text-xs text-subtle">
                  {t.admin.reporter}: {reporter?.full_name} ({reporter?.email}) · {formatDateTime(c.created_at, locale)}
                </p>
                {c.resolution ? (
                  <p className="mt-2 text-sm text-muted">
                    {t.admin.resolution}: {c.resolution}
                  </p>
                ) : null}
                {c.status === "open" || c.status === "in_review" ? (
                  <div className="mt-4 flex flex-wrap items-start gap-2 border-t border-line pt-4">
                    {c.status === "open" ? (
                      <AdminButton action={adminHandleComplaint} fields={{ id: c.id, status: "in_review" }}>
                        {t.admin.takeInReview}
                      </AdminButton>
                    ) : null}
                    <AdminReasonForm
                      action={adminHandleComplaint}
                      fields={{ id: c.id, status: "resolved" }}
                      name="resolution"
                      label={t.admin.resolve}
                      variant="primary"
                      extra={c.product && c.product.status !== "blocked" ? <BlockCheckbox /> : undefined}
                    />
                    <AdminReasonForm action={adminHandleComplaint} fields={{ id: c.id, status: "dismissed" }} name="resolution" label={t.admin.dismiss} />
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
