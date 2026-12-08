import Link from "next/link";
import { ClipboardList, Gauge, Leaf, PackageCheck, PackagePlus, Search } from "lucide-react";
import { requireRole } from "@/lib/auth";
import { ACTIVE_RESERVATION, getOrgReservations, savedKg } from "@/lib/data/dashboard";
import { formatNumber } from "@/lib/format";
import { fmt } from "@/lib/i18n";
import { getI18n } from "@/lib/i18n/server";
import { buttonClass } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { StatCard } from "@/components/ui/stat-card";
import { OrgStatusBanner } from "@/components/dashboard/org-status-banner";
import { PageHeader } from "@/components/dashboard/page-header";
import { ReservationCard } from "@/components/dashboard/reservation-card";
import { localized } from "@/lib/content-i18n";

export default async function RecipientOverview() {
  const user = await requireRole(["recipient"]);
  const { t, locale } = await getI18n();
  const all = user.org ? await getOrgReservations(user.org.id, "recipient") : [];
  const active = all.filter((r) => (ACTIVE_RESERVATION as readonly string[]).includes(r.status));
  const completed = all.filter((r) => r.status === "completed");

  return (
    <>
      <PageHeader
        title={fmt(t.dashboard.welcome, { name: user.profile.full_name.split(" ")[0] || "" })}
        subtitle={localized(user.org?.name, locale)}
        action={
          <div className="flex flex-wrap gap-2">
            {user.org && (user.org.status === "verified" || user.org.status === "pending") ? (
              <Link href="/dashboard/store/products/new" className={buttonClass("primary", "md")}>
                <PackagePlus className="size-4" aria-hidden /> {t.dashboard.newProduct}
              </Link>
            ) : null}
            <Link href="/catalog" className={buttonClass("secondary", "md")}>
              <Search className="size-4" aria-hidden /> {t.recipient.findProducts}
            </Link>
          </div>
        }
      />
      <OrgStatusBanner org={user.org} t={t} profileHref="/dashboard/recipient/profile" />
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <StatCard icon={<ClipboardList className="size-5" />} value={formatNumber(active.length, locale)} label={t.recipient.statsActive} />
        <StatCard icon={<Gauge className="size-5" />} value={formatNumber(user.org?.reservation_limit ?? 0, locale)} label={t.recipient.statsLimit} />
        <StatCard icon={<PackageCheck className="size-5" />} value={formatNumber(completed.length, locale)} label={t.recipient.statsCompleted} />
        <StatCard accent icon={<Leaf className="size-5" />} value={formatNumber(savedKg(all), locale, 1)} label={t.recipient.statsKg} />
      </div>
      <section>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-bold text-fg">{t.recipient.reservationsTitle}</h2>
          <Link href="/dashboard/recipient/reservations" className="text-sm font-semibold text-accent-text hover:underline">
            {t.common.showAll}
          </Link>
        </div>
        {active.length === 0 ? (
          <EmptyState
            icon={<ClipboardList className="size-6" />}
            title={t.recipient.reservationsEmpty}
            action={
              <Link href="/catalog" className={buttonClass("secondary", "md")}>
                {t.recipient.findProducts}
              </Link>
            }
          />
        ) : (
          <div className="space-y-3">
            {active.slice(0, 4).map((r) => (
              <ReservationCard key={r.id} r={r} side="recipient" t={t} locale={locale} />
            ))}
          </div>
        )}
      </section>
    </>
  );
}
