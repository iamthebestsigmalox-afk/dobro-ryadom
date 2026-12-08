import { ClipboardList } from "lucide-react";
import { requireRole } from "@/lib/auth";
import { getContacts, getOrgReservations, getVolunteerContact } from "@/lib/data/dashboard";
import { getI18n } from "@/lib/i18n/server";
import { EmptyState } from "@/components/ui/empty-state";
import { OrgStatusBanner } from "@/components/dashboard/org-status-banner";
import { PageHeader } from "@/components/dashboard/page-header";
import { ReservationCard } from "@/components/dashboard/reservation-card";
import { DonorReservationActions } from "@/components/dashboard/reservation-actions";
import { Tabs } from "@/components/dashboard/tabs";

const GROUPS = {
  pending: ["pending"],
  active: ["confirmed", "in_transit", "delivered"],
  closed: ["completed", "rejected", "cancelled", "expired"],
} as const;

export default async function StoreReservations({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const { tab: rawTab } = await searchParams;
  const tab = (rawTab && rawTab in GROUPS ? rawTab : "pending") as keyof typeof GROUPS;
  const user = await requireRole(["donor", "recipient"]);
  const { t, locale } = await getI18n();
  const all = user.org ? await getOrgReservations(user.org.id, "donor") : [];
  const list = all.filter((r) => (GROUPS[tab] as readonly string[]).includes(r.status));
  const contacts = await getContacts(list.map((r) => r.recipient_org_id));
  const volunteers = await Promise.all(list.map((r) => (r.needs_delivery && tab === "active" ? getVolunteerContact(r.id) : Promise.resolve(null))));

  const count = (k: keyof typeof GROUPS) => all.filter((r) => (GROUPS[k] as readonly string[]).includes(r.status)).length;

  return (
    <>
      <PageHeader title={t.store.reservationsTitle} />
      <OrgStatusBanner org={user.org} t={t} profileHref="/dashboard/store/profile" />
      <Tabs
        active={tab}
        tabs={[
          { key: "pending", label: t.store.tabPending, href: "/dashboard/store/reservations", count: count("pending") },
          { key: "active", label: t.store.tabActive, href: "/dashboard/store/reservations?tab=active", count: count("active") },
          { key: "closed", label: t.store.tabClosed, href: "/dashboard/store/reservations?tab=closed", count: count("closed") },
        ]}
      />
      {list.length === 0 ? (
        <EmptyState icon={<ClipboardList className="size-6" />} title={t.store.noReservations} />
      ) : (
        <div className="space-y-3">
          {list.map((r, i) => (
            <ReservationCard
              key={r.id}
              r={r}
              side="donor"
              t={t}
              locale={locale}
              contact={contacts[r.recipient_org_id]}
              volunteer={volunteers[i]}
              actions={tab !== "closed" ? <DonorReservationActions id={r.id} status={r.status} boxes={r.boxes_count} /> : undefined}
            />
          ))}
        </div>
      )}
    </>
  );
}
