import Link from "next/link";
import { ClipboardList, Leaf, PackageCheck, PackagePlus, Store } from "lucide-react";
import { requireRole } from "@/lib/auth";
import { getOrgReservations, savedKg } from "@/lib/data/dashboard";
import { formatNumber } from "@/lib/format";
import { fmt } from "@/lib/i18n";
import { getI18n } from "@/lib/i18n/server";
import { createClient } from "@/lib/supabase/server";
import { buttonClass } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { StatCard } from "@/components/ui/stat-card";
import { OrgStatusBanner } from "@/components/dashboard/org-status-banner";
import { PageHeader } from "@/components/dashboard/page-header";
import { ReservationCard } from "@/components/dashboard/reservation-card";
import { localized } from "@/lib/content-i18n";

export default async function StoreOverview() {
  const user = await requireRole(["donor", "recipient"]);
  const { t, locale } = await getI18n();
  const org = user.org;
  const supabase = await createClient();

  const [reservations, active] = org
    ? await Promise.all([
        getOrgReservations(org.id, "donor"),
        supabase.from("products").select("id", { count: "exact", head: true }).eq("organization_id", org.id).in("status", ["published", "pending_review", "reserved"]),
      ])
    : [[], { count: 0 }];
  const pending = reservations.filter((r) => r.status === "pending");
  const completed = reservations.filter((r) => r.status === "completed");

  return (
    <>
      <PageHeader
        title={fmt(t.dashboard.welcome, { name: user.profile.full_name.split(" ")[0] || "" })}
        subtitle={localized(org?.name, locale)}
        action={
          org?.status === "verified" ? (
            <Link href="/dashboard/store/products/new" className={buttonClass("primary", "md")}>
              <PackagePlus className="size-4" aria-hidden /> {t.dashboard.newProduct}
            </Link>
          ) : null
        }
      />
      <OrgStatusBanner org={org} t={t} profileHref="/dashboard/store/profile" />
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <StatCard icon={<Store className="size-5" />} value={formatNumber(active.count ?? 0, locale)} label={t.store.statsActive} />
        <StatCard icon={<ClipboardList className="size-5" />} value={formatNumber(pending.length, locale)} label={t.store.statsPending} />
        <StatCard icon={<PackageCheck className="size-5" />} value={formatNumber(completed.length, locale)} label={t.store.statsCompleted} />
        <StatCard accent icon={<Leaf className="size-5" />} value={formatNumber(savedKg(reservations), locale, 1)} label={t.store.statsSaved} />
      </div>
      <section>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-bold text-fg">{t.store.recentReservations}</h2>
          <Link href="/dashboard/store/reservations" className="text-sm font-semibold text-accent-text hover:underline">
            {t.common.showAll}
          </Link>
        </div>
        {reservations.length === 0 ? (
          <EmptyState icon={<ClipboardList className="size-6" />} title={t.store.noReservations} />
        ) : (
          <div className="space-y-3">
            {reservations.slice(0, 4).map((r) => (
              <ReservationCard key={r.id} r={r} side="donor" t={t} locale={locale} />
            ))}
          </div>
        )}
      </section>
    </>
  );
}
