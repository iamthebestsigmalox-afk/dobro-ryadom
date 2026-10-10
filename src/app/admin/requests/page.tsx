import { Inbox, Mail, Phone } from "lucide-react";
import { adminMarkRequest } from "@/actions/admin";
import { cityName } from "@/lib/constants";
import { formatDateTime } from "@/lib/format";
import { getI18n } from "@/lib/i18n/server";
import { createClient } from "@/lib/supabase/server";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { AdminButton } from "@/components/admin/admin-forms";
import { PageHeader } from "@/components/dashboard/page-header";

export default async function AdminRequests() {
  const { t, locale } = await getI18n();
  const supabase = await createClient();
  const { data: requests } = await supabase.from("contact_requests").select("*").order("created_at", { ascending: false }).limit(200);

  return (
    <>
      <PageHeader title={t.admin.requests} />
      {!requests?.length ? (
        <EmptyState icon={<Inbox className="size-6" />} title={t.admin.emptyQueue} />
      ) : (
        <ul className="space-y-3">
          {requests.map((r) => (
            <li key={r.id} className="rounded-2xl border border-line bg-surface p-5 shadow-soft">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="font-bold text-fg">
                    {r.name}
                    {r.organization ? <span className="font-normal text-muted"> · {r.organization}</span> : null}
                  </p>
                  <p className="text-sm text-muted">
                    {t.home.contact.kinds[r.kind as keyof typeof t.home.contact.kinds]}
                    {r.city ? ` · ${cityName(r.city, locale)}` : ""} · {formatDateTime(r.created_at, locale)}
                  </p>
                </div>
                <Badge tone={r.status === "new" ? "amber" : "green"}>{r.status === "new" ? t.admin.new : t.admin.processed}</Badge>
              </div>
              <div className="mt-2 flex flex-wrap gap-4 text-sm">
                <a href={`tel:${r.phone.replace(/[^+\d]/g, "")}`} className="inline-flex items-center gap-1.5 text-accent-text hover:underline">
                  <Phone className="size-4" aria-hidden /> {r.phone}
                </a>
                {r.email ? (
                  <a href={`mailto:${r.email}`} className="inline-flex items-center gap-1.5 text-accent-text hover:underline">
                    <Mail className="size-4" aria-hidden /> {r.email}
                  </a>
                ) : null}
              </div>
              {r.message ? <p className="mt-3 rounded-xl bg-surface-2 px-3 py-2 text-sm text-fg">{r.message}</p> : null}
              {r.status === "new" ? (
                <div className="mt-3">
                  <AdminButton action={adminMarkRequest} fields={{ id: r.id }}>
                    {t.admin.markProcessed}
                  </AdminButton>
                </div>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
