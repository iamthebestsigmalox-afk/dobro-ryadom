import { formatDateTime } from "@/lib/format";
import { getI18n } from "@/lib/i18n/server";
import { createClient } from "@/lib/supabase/server";
import { Pagination } from "@/components/ui/pagination";
import { PageHeader } from "@/components/dashboard/page-header";

const PER_PAGE = 50;

export default async function AdminLogs({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const page = Math.max(1, Number((await searchParams).page ?? 1) || 1);
  const { t, locale } = await getI18n();
  const supabase = await createClient();
  const from = (page - 1) * PER_PAGE;
  const { data: logs, count } = await supabase
    .from("moderation_logs")
    .select("*, actor:profiles(full_name, email)", { count: "exact" })
    .order("created_at", { ascending: false })
    .range(from, from + PER_PAGE - 1);

  return (
    <>
      <PageHeader title={t.admin.logs} />
      <div className="overflow-x-auto rounded-2xl border border-line bg-surface shadow-soft">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead className="border-b border-line bg-bg-subtle text-xs uppercase tracking-wide text-subtle">
            <tr>
              <th className="px-4 py-3">{t.common.date}</th>
              <th className="px-4 py-3">{t.admin.action}</th>
              <th className="px-4 py-3">{t.admin.target}</th>
              <th className="px-4 py-3">{t.admin.actor}</th>
              <th className="px-4 py-3">{t.common.reason}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {(logs ?? []).map((l) => {
              const actor = l.actor as { full_name: string; email: string | null } | null;
              const details = l.details as Record<string, unknown>;
              return (
                <tr key={l.id} className="align-top">
                  <td className="whitespace-nowrap px-4 py-3 text-muted">{formatDateTime(l.created_at, locale)}</td>
                  <td className="px-4 py-3 font-mono text-xs font-semibold text-fg">{l.action}</td>
                  <td className="px-4 py-3 text-muted">
                    <span className="text-fg">{l.target_type}</span>
                    {details?.title || details?.name ? <span className="block text-xs">{String(details.title ?? details.name)}</span> : null}
                  </td>
                  <td className="px-4 py-3 text-muted">{actor?.full_name ?? "system"}</td>
                  <td className="max-w-xs px-4 py-3 text-muted">{l.reason ?? "—"}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <Pagination page={page} pages={Math.max(1, Math.ceil((count ?? 0) / PER_PAGE))} basePath="/admin/logs" params={{}} t={t} />
    </>
  );
}
