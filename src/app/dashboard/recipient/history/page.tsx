import { requireRole } from "@/lib/auth";
import { getOrgReservations, savedKg } from "@/lib/data/dashboard";
import { getI18n } from "@/lib/i18n/server";
import { HistoryTable } from "@/components/dashboard/history-table";
import { PageHeader } from "@/components/dashboard/page-header";

export default async function RecipientHistory() {
  const user = await requireRole(["recipient"]);
  const { t, locale } = await getI18n();
  const rows = user.org ? await getOrgReservations(user.org.id, "recipient", ["completed"]) : [];
  return (
    <>
      <PageHeader title={t.recipient.historyTitle} />
      <HistoryTable rows={rows} side="recipient" t={t} locale={locale} emptyText={t.recipient.historyEmpty} totalKg={savedKg(rows)} />
    </>
  );
}
