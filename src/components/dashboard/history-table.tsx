import { History } from "lucide-react";
import type { Locale } from "@/lib/constants";
import type { OrgReservation } from "@/lib/data/dashboard";
import { formatDate, formatNumber, formatQuantity } from "@/lib/format";
import type { Dictionary } from "@/lib/i18n";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";

export function HistoryTable({
  rows,
  side,
  t,
  locale,
  emptyText,
  totalKg,
}: {
  rows: OrgReservation[];
  side: "donor" | "recipient";
  t: Dictionary;
  locale: Locale;
  emptyText: string;
  totalKg: number;
}) {
  if (rows.length === 0) return <EmptyState icon={<History className="size-6" />} title={emptyText} />;
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-3 text-sm">
        <span className="rounded-xl bg-surface-2 px-3 py-2 text-muted">
          {t.store.totalTransfers}: <strong className="text-fg">{rows.length}</strong>
        </span>
        <span className="rounded-xl bg-accent-soft px-3 py-2 text-accent-text">
          {t.store.totalKg}: <strong>{formatNumber(totalKg, locale, 1)}</strong>
        </span>
      </div>
      <div className="overflow-x-auto rounded-2xl border border-line bg-surface shadow-soft">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="border-b border-line bg-bg-subtle text-xs uppercase tracking-wide text-subtle">
            <tr>
              <th className="px-4 py-3 font-semibold">{t.common.date}</th>
              <th className="px-4 py-3 font-semibold">{t.store.colProduct}</th>
              <th className="px-4 py-3 font-semibold">{side === "donor" ? t.store.recipient : t.recipient.donor}</th>
              <th className="px-4 py-3 font-semibold">{t.common.quantity}</th>
              <th className="px-4 py-3 font-semibold">{t.store.receiptNote}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.map((r) => (
              <tr key={r.id} className="align-top">
                <td className="whitespace-nowrap px-4 py-3 text-muted">{formatDate(r.completed_at, locale)}</td>
                <td className="px-4 py-3 font-medium text-fg">
                  {r.product?.title}
                  {r.is_demo ? <Badge tone="navy" className="ml-2">{t.common.demo}</Badge> : null}
                </td>
                <td className="px-4 py-3 text-fg">{side === "donor" ? r.recipient?.name : r.donor?.name}</td>
                <td className="whitespace-nowrap px-4 py-3 text-fg">{r.product ? formatQuantity(r.quantity, r.product.unit, locale, t) : r.quantity}</td>
                <td className="max-w-xs px-4 py-3 text-muted">{r.receipt_note ?? "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
