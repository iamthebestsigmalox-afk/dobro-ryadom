import Link from "next/link";
import { ClipboardList } from "lucide-react";
import { requireRole } from "@/lib/auth";
import { getContacts, getOrgReservations, getVolunteerContact } from "@/lib/data/dashboard";
import { getI18n } from "@/lib/i18n/server";
import { buttonClass } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { OrgStatusBanner } from "@/components/dashboard/org-status-banner";
import { PageHeader } from "@/components/dashboard/page-header";
import { ReservationCard } from "@/components/dashboard/reservation-card";
import { RecipientReservationActions } from "@/components/dashboard/reservation-actions";
import { Tabs } from "@/components/dashboard/tabs";

const GROUPS = {
  active: ["pending", "confirmed", "in_transit", "delivered"],
  closed: ["completed", "rejected", "cancelled", "expired"],
} as const;

export default async function RecipientReservations({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const { tab: rawTab } = await searchParams;
  const tab = (rawTab === "closed" ? "closed" : "active") as keyof typeof GROUPS;
  const user = await requireRole(["recipient"]);
  const { t, locale } = await getI18n();
  const all = user.org ? await getOrgReservations(user.org.id, "recipient") : [];
  const list = all.filter((r) => (GROUPS[tab] as readonly string[]).includes(r.status));
  const contacts = await getContacts(list.map((r) => r.donor_org_id));
  const volunteers = await Promise.all(list.map((r) => (r.needs_delivery && tab === "active" ? getVolunteerContact(r.id) : Promise.resolve(null))));
  const count = (k: keyof typeof GROUPS) => all.filter((r) => (GROUPS[k] as readonly string[]).includes(r.status)).length;

  return (
    <>
      <PageHeader
        title={t.recipient.reservationsTitle}
        action={
          <Link href="/catalog" className={buttonClass("secondary", "md")}>
            {t.recipient.findProducts}
          </Link>
        }
      />
      <OrgStatusBanner org={user.org} t={t} profileHref="/dashboard/recipient/profile" />
      <Tabs
        active={tab}
        tabs={[
          { key: "active", label: t.store.tabActive, href: "/dashboard/recipient/reservations", count: count("active") },
          { key: "closed", label: t.store.tabClosed, href: "/dashboard/recipient/reservations?tab=closed", count: count("closed") },
        ]}
      />
      {list.length === 0 ? (
        <EmptyState icon={<ClipboardList className="size-6" />} title={t.recipient.reservationsEmpty} />
      ) : (
        <div className="space-y-3">
          {list.map((r, i) => (
            <ReservationCard
              key={r.id}
              r={r}
              side="recipient"
              t={t}
              locale={locale}
              contact={contacts[r.donor_org_id]}
              volunteer={volunteers[i]}
              actions={tab === "active" ? <RecipientReservationActions id={r.id} status={r.status} /> : undefined}
            />
          ))}
          {tab === "active" && list.some((r) => r.status === "pending") ? (
            <p className="text-xs text-subtle">{t.recipient.contactsHidden}</p>
          ) : null}
        </div>
      )}
    </>
  );
}
