import Link from "next/link";
import { Building2, Flag, Inbox, Leaf, PackageCheck, ShieldCheck, Users } from "lucide-react";
import { getPublicStats } from "@/lib/data/catalog";
import { formatDateTime, formatNumber } from "@/lib/format";
import { getI18n } from "@/lib/i18n/server";
import { createClient } from "@/lib/supabase/server";
import { StatCard } from "@/components/ui/stat-card";
import { PageHeader } from "@/components/dashboard/page-header";

const STATUSES = ["published", "pending_review", "reserved", "completed", "draft", "expired", "removed", "blocked"] as const;
const BAR_COLORS: Record<string, string> = {
  published: "bg-brand-500",
  pending_review: "bg-amber-400",
  reserved: "bg-sky-500",
  completed: "bg-violet-500",
  draft: "bg-navy-300",
  expired: "bg-navy-200 dark:bg-navy-600",
  removed: "bg-navy-200 dark:bg-navy-600",
  blocked: "bg-red-500",
};

export default async function AdminOverview() {
  const { t, locale } = await getI18n();
  const supabase = await createClient();
  const head = { count: "exact" as const, head: true };
  const [stats, orgs, products, complaints, volunteers, requests, logs, ...byStatus] = await Promise.all([
    getPublicStats(),
    supabase.from("organizations").select("id", head).eq("status", "pending"),
    supabase.from("products").select("id", head).eq("status", "pending_review"),
    supabase.from("complaints").select("id", head).in("status", ["open", "in_review"]),
    supabase.from("profiles").select("id", head).eq("role", "volunteer").eq("is_verified", false).eq("is_blocked", false),
    supabase.from("contact_requests").select("id", head).eq("status", "new"),
    supabase.from("moderation_logs").select("id, action, target_type, reason, created_at, actor:profiles(full_name)").order("created_at", { ascending: false }).limit(8),
    ...STATUSES.map((s) => supabase.from("products").select("id", head).eq("status", s)),
  ]);
  const counts = STATUSES.map((s, i) => ({ status: s, count: byStatus[i].count ?? 0 }));
  const max = Math.max(1, ...counts.map((c) => c.count));

  const queues = [
    { href: "/admin/organizations?status=pending", label: t.admin.queueOrgs, value: orgs.count ?? 0, icon: Building2 },
    { href: "/admin/products?status=pending_review", label: t.admin.queueProducts, value: products.count ?? 0, icon: ShieldCheck },
    { href: "/admin/complaints", label: t.admin.queueComplaints, value: complaints.count ?? 0, icon: Flag },
    { href: "/admin/users?role=volunteer", label: t.admin.queueVolunteers, value: volunteers.count ?? 0, icon: Users },
    { href: "/admin/requests", label: t.admin.queueRequests, value: requests.count ?? 0, icon: Inbox },
  ];

  return (
    <>
      <PageHeader title={t.admin.title} />
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-5">
        {queues.map((q) => (
          <Link key={q.href} href={q.href} className="group rounded-2xl border border-line bg-surface p-5 shadow-soft transition hover:-translate-y-0.5 hover:border-brand-400">
            <q.icon className={q.value ? "size-5 text-amber-500" : "size-5 text-subtle"} aria-hidden />
            <p className="mt-3 font-display text-3xl font-extrabold text-fg">{q.value}</p>
            <p className="mt-1 text-sm text-muted group-hover:text-fg">{q.label}</p>
          </Link>
        ))}
      </div>

      <section>
        <h2 className="mb-4 text-lg font-bold text-fg">{t.admin.platform}</h2>
        <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
          <StatCard accent icon={<Leaf className="size-5" />} value={formatNumber(stats.saved_kg, locale)} label={t.home.stats.savedKg} />
          <StatCard icon={<PackageCheck className="size-5" />} value={formatNumber(stats.transfers, locale)} label={t.home.stats.transfers} />
          <StatCard icon={<Building2 className="size-5" />} value={`${stats.donors} / ${stats.recipients}`} label={`${t.roles.donor} / ${t.roles.recipient}`} />
          <StatCard icon={<Users className="size-5" />} value={formatNumber(stats.volunteers, locale)} label={t.home.stats.volunteers} />
        </div>
      </section>

      <div className="grid gap-6 xl:grid-cols-2">
        <section className="rounded-2xl border border-line bg-surface p-5 shadow-soft sm:p-6">
          <h2 className="mb-5 text-base font-bold text-fg">{t.admin.chartTitle}</h2>
          <ul className="space-y-3">
            {counts.map((c) => (
              <li key={c.status} className="grid grid-cols-[10rem_1fr_2.5rem] items-center gap-3 text-sm">
                <Link href={`/admin/products?status=${c.status}`} className="truncate text-muted hover:text-fg">
                  {t.productStatus[c.status]}
                </Link>
                <span className="h-2.5 overflow-hidden rounded-full bg-surface-2">
                  <span className={`block h-full rounded-full ${BAR_COLORS[c.status]}`} style={{ width: `${(c.count / max) * 100}%` }} />
                </span>
                <span className="text-right font-semibold tabular-nums text-fg">{c.count}</span>
              </li>
            ))}
          </ul>
        </section>
        <section className="rounded-2xl border border-line bg-surface p-5 shadow-soft sm:p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-bold text-fg">{t.admin.logs}</h2>
            <Link href="/admin/logs" className="text-sm font-semibold text-accent-text hover:underline">
              {t.common.showAll}
            </Link>
          </div>
          <ul className="divide-y divide-line text-sm">
            {(logs.data ?? []).map((l) => (
              <li key={l.id} className="flex items-start justify-between gap-3 py-2.5">
                <div className="min-w-0">
                  <p className="font-mono text-xs font-semibold text-fg">{l.action}</p>
                  <p className="truncate text-xs text-muted">{(l.actor as { full_name: string } | null)?.full_name ?? "system"}{l.reason ? ` · ${l.reason}` : ""}</p>
                </div>
                <span className="shrink-0 text-xs text-subtle">{formatDateTime(l.created_at, locale)}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}
