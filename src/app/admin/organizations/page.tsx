import { Building2, MapPin, Phone } from "lucide-react";
import { adminSetLimit, adminSetOrgStatus } from "@/actions/admin";
import { cityName } from "@/lib/constants";
import { formatDate } from "@/lib/format";
import { getI18n } from "@/lib/i18n/server";
import { createClient } from "@/lib/supabase/server";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { StatusBadge } from "@/components/ui/status-badge";
import { AdminButton, AdminReasonForm, LimitForm } from "@/components/admin/admin-forms";
import { FilterChips } from "@/components/admin/filter-chips";
import { PageHeader } from "@/components/dashboard/page-header";

const STATUSES = ["pending", "verified", "rejected", "suspended", "all"] as const;

export default async function AdminOrganizations({ searchParams }: { searchParams: Promise<{ status?: string; kind?: string }> }) {
  const sp = await searchParams;
  const status = (STATUSES as readonly string[]).includes(sp.status ?? "") ? sp.status! : "pending";
  const kind = sp.kind === "donor" || sp.kind === "recipient" ? sp.kind : undefined;
  const { t, locale } = await getI18n();
  const supabase = await createClient();

  let query = supabase
    .from("organizations")
    .select("*, private:organization_private(*), owner:profiles!organizations_owner_id_fkey(full_name, email, phone)")
    .order("created_at", { ascending: false })
    .limit(100);
  if (status !== "all") query = query.eq("status", status as never);
  if (kind) query = query.eq("kind", kind);
  const { data: orgs, error } = await query;
  if (error) console.error(error.message);

  const href = (s: string, k?: string) => `/admin/organizations?status=${s}${k ? `&kind=${k}` : ""}`;

  return (
    <>
      <PageHeader title={t.admin.organizations} />
      <FilterChips
        active={status}
        items={STATUSES.map((s) => ({ key: s, label: s === "all" ? t.common.all : t.orgStatus[s], href: href(s, kind) }))}
      />
      <FilterChips
        active={kind ?? "any"}
        items={[
          { key: "any", label: t.common.all, href: href(status) },
          { key: "donor", label: t.roles.donor, href: href(status, "donor") },
          { key: "recipient", label: t.roles.recipient, href: href(status, "recipient") },
        ]}
      />
      {!orgs?.length ? (
        <EmptyState icon={<Building2 className="size-6" />} title={t.admin.emptyQueue} />
      ) : (
        <ul className="space-y-4">
          {orgs.map((o) => {
            const priv = Array.isArray(o.private) ? o.private[0] : o.private;
            const owner = o.owner as { full_name: string; email: string | null; phone: string | null } | null;
            return (
              <li key={o.id} className="rounded-2xl border border-line bg-surface p-5 shadow-soft">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-lg font-bold text-fg">{o.name}</p>
                    <p className="mt-0.5 text-sm text-muted">
                      {t.roles[o.kind]} · {t.orgTypes[o.org_type]}
                    </p>
                  </div>
                  <div className="flex gap-1.5">
                    {o.is_demo ? <Badge tone="navy">{t.common.demo}</Badge> : null}
                    <StatusBadge kind="org" status={o.status} t={t} />
                  </div>
                </div>
                <div className="mt-4 grid gap-4 text-sm md:grid-cols-3">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-subtle">{t.common.address}</p>
                    <p className="mt-1 flex gap-1.5 text-fg">
                      <MapPin className="mt-0.5 size-4 shrink-0 text-subtle" aria-hidden />
                      {cityName(o.city, locale)}, {o.address}
                    </p>
                    {o.working_hours ? <p className="mt-1 text-muted">{o.working_hours}</p> : null}
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-subtle">{t.admin.legal}</p>
                    {priv ? (
                      <>
                        <p className="mt-1 text-fg">{priv.legal_name}</p>
                        <p className="font-mono text-muted">{priv.tax_id}</p>
                        {priv.sanitary_info ? <p className="text-muted">{priv.sanitary_info}</p> : null}
                      </>
                    ) : (
                      <p className="mt-1 text-muted">—</p>
                    )}
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-subtle">{t.admin.owner}</p>
                    <p className="mt-1 text-fg">{priv?.contact_name ?? owner?.full_name}</p>
                    {priv?.contact_phone ? (
                      <p className="flex items-center gap-1.5 text-muted">
                        <Phone className="size-3.5" aria-hidden /> {priv.contact_phone}
                      </p>
                    ) : null}
                    <p className="text-muted">{owner?.email}</p>
                    <p className="mt-1 text-xs text-subtle">
                      {t.admin.registered}: {formatDate(o.created_at, locale)}
                    </p>
                  </div>
                </div>
                {o.description ? <p className="mt-3 text-sm text-muted">{o.description}</p> : null}
                {o.status_reason ? (
                  <p className="mt-3 rounded-xl bg-surface-2 px-3 py-2 text-sm text-muted">
                    {t.common.reason}: {o.status_reason}
                  </p>
                ) : null}
                <div className="mt-4 flex flex-wrap items-start gap-2 border-t border-line pt-4">
                  {o.status !== "verified" ? (
                    <AdminButton action={adminSetOrgStatus} fields={{ id: o.id, status: "verified" }} variant="primary">
                      {t.admin.verify}
                    </AdminButton>
                  ) : null}
                  {o.status === "pending" ? (
                    <AdminReasonForm action={adminSetOrgStatus} fields={{ id: o.id, status: "rejected" }} label={t.admin.reject} variant="danger" />
                  ) : null}
                  {o.status === "verified" ? (
                    <AdminReasonForm action={adminSetOrgStatus} fields={{ id: o.id, status: "suspended" }} label={t.admin.suspend} variant="danger" />
                  ) : null}
                  {o.status === "suspended" || o.status === "rejected" ? (
                    <AdminButton action={adminSetOrgStatus} fields={{ id: o.id, status: "pending" }}>
                      {t.admin.restore}
                    </AdminButton>
                  ) : null}
                  {o.kind === "recipient" ? (
                    <div className="ml-auto">
                      <LimitForm action={adminSetLimit} id={o.id} value={o.reservation_limit} />
                    </div>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
