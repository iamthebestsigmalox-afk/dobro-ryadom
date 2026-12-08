import { requireRole } from "@/lib/auth";
import { getOrgReservations, savedKg } from "@/lib/data/dashboard";
import { getI18n } from "@/lib/i18n/server";
import { HistoryTable } from "@/components/dashboard/history-table";
import { PageHeader } from "@/components/dashboard/page-header";

export default async function StoreHistory() {
  const user = await requireRole(["donor", "recipient"]);
  const { t, locale } = await getI18n();
  const rows = user.org ? await getOrgReservations(user.org.id, "donor", ["completed"]) : [];
  return (
    <>
      <PageHeader title={t.store.historyTitle} />
      <HistoryTable rows={rows} side="donor" t={t} locale={locale} emptyText={t.store.historyEmpty} totalKg={savedKg(rows)} />
    </>
  );
}
