import { Users } from "lucide-react";
import { adminSetUser } from "@/actions/admin";
import { cityName } from "@/lib/constants";
import { formatDate } from "@/lib/format";
import { getI18n } from "@/lib/i18n/server";
import { getSessionUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { AdminButton, AdminReasonForm } from "@/components/admin/admin-forms";
import { FilterChips } from "@/components/admin/filter-chips";
import { PageHeader } from "@/components/dashboard/page-header";

const ROLES = ["volunteer", "donor", "recipient", "admin", "all"] as const;

export default async function AdminUsers({ searchParams }: { searchParams: Promise<{ role?: string }> }) {
  const sp = await searchParams;
  const role = (ROLES as readonly string[]).includes(sp.role ?? "") ? sp.role! : "volunteer";
  const { t, locale } = await getI18n();
  const me = await getSessionUser();
  const supabase = await createClient();
  let query = supabase.from("profiles").select("*").order("created_at", { ascending: false }).limit(200);
  if (role !== "all") query = query.eq("role", role as never);
  const { data: users } = await query;

  return (
    <>
      <PageHeader title={t.admin.users} />
      <FilterChips active={role} items={ROLES.map((r) => ({ key: r, label: r === "all" ? t.common.all : t.roles[r], href: `/admin/users?role=${r}` }))} />
      {!users?.length ? (
        <EmptyState icon={<Users className="size-6" />} title={t.admin.emptyQueue} />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-line bg-surface shadow-soft">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="border-b border-line bg-bg-subtle text-xs uppercase tracking-wide text-subtle">
              <tr>
                <th className="px-4 py-3">{t.auth.fullName}</th>
                <th className="px-4 py-3">{t.admin.role}</th>
                <th className="px-4 py-3">{t.common.city}</th>
                <th className="px-4 py-3">{t.common.status}</th>
                <th className="px-4 py-3">{t.common.actions}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {users.map((u) => (
                <tr key={u.id} className="align-top">
                  <td className="px-4 py-3">
                    <p className="font-medium text-fg">{u.full_name || "—"}</p>
                    <p className="text-xs text-muted">{u.email}</p>
                    {u.phone ? <p className="text-xs text-muted">{u.phone}</p> : null}
                    <p className="text-xs text-subtle">{formatDate(u.created_at, locale)}</p>
                  </td>
                  <td className="px-4 py-3 text-fg">{t.roles[u.role]}</td>
                  <td className="px-4 py-3 text-muted">{cityName(u.city, locale) || "—"}</td>
                  <td className="space-x-1 px-4 py-3">
                    {u.is_demo ? <Badge tone="navy">{t.common.demo}</Badge> : null}
                    {u.is_blocked ? <Badge tone="red">{t.admin.blocked}</Badge> : null}
                    {u.role === "volunteer" ? (
                      u.is_verified ? <Badge tone="green">{t.admin.verified}</Badge> : <Badge tone="amber">{t.orgStatus.pending}</Badge>
                    ) : null}
                  </td>
                  <td className="px-4 py-3">
                    {u.id === me?.id ? null : (
                      <div className="flex flex-wrap items-start gap-2">
                        {u.role === "volunteer" && !u.is_verified ? (
                          <AdminButton action={adminSetUser} fields={{ id: u.id, verified: "true" }} variant="primary">
                            {t.admin.verifyVolunteer}
                          </AdminButton>
                        ) : null}
                        {u.role === "volunteer" && u.is_verified ? (
                          <AdminButton action={adminSetUser} fields={{ id: u.id, verified: "false" }}>
                            {t.admin.unverify}
                          </AdminButton>
                        ) : null}
                        {u.is_blocked ? (
                          <AdminButton action={adminSetUser} fields={{ id: u.id, blocked: "false" }}>
                            {t.admin.unblockUser}
                          </AdminButton>
                        ) : (
                          <AdminReasonForm action={adminSetUser} fields={{ id: u.id, blocked: "true" }} label={t.admin.blockUser} variant="danger" />
                        )}
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
