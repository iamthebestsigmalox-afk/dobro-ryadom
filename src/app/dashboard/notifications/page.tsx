import Link from "next/link";
import { Bell, CheckCheck } from "lucide-react";
import { markNotificationsRead } from "@/actions/profile";
import { requireUser } from "@/lib/auth";
import { formatDateTime } from "@/lib/format";
import { fmt } from "@/lib/i18n";
import { getI18n } from "@/lib/i18n/server";
import { notificationText } from "@/lib/notifications";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/cn";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/dashboard/page-header";

export default async function NotificationsPage() {
  const user = await requireUser("/dashboard/notifications");
  const { t, locale } = await getI18n();
  const supabase = await createClient();
  const { data } = await supabase
    .from("notifications")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(100);
  const items = data ?? [];
  const unread = items.filter((n) => !n.read_at).length;

  return (
    <>
      <PageHeader
        title={t.notificationsPage.title}
        subtitle={unread ? fmt(t.notificationsPage.unread, { n: unread }) : undefined}
        action={
          unread ? (
            <form action={markNotificationsRead}>
              <button type="submit" className="inline-flex items-center gap-2 rounded-xl border border-line px-3.5 py-2 text-sm font-semibold text-fg hover:bg-surface-2">
                <CheckCheck className="size-4" aria-hidden /> {t.notificationsPage.markAll}
              </button>
            </form>
          ) : null
        }
      />
      {items.length === 0 ? (
        <EmptyState icon={<Bell className="size-6" />} title={t.notificationsPage.empty} />
      ) : (
        <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface shadow-soft">
          {items.map((n) => {
            const alert = n.type === "product_safety_alert";
            return (
              <li key={n.id} className={cn("flex gap-4 px-5 py-4", !n.read_at && "bg-accent-soft/50", alert && "bg-red-50 dark:bg-red-500/10")}>
                <span className={cn("mt-1.5 size-2.5 shrink-0 rounded-full", n.read_at ? "bg-transparent" : alert ? "bg-red-500" : "bg-brand-500")} aria-hidden />
                <div className="min-w-0 flex-1">
                  <p className={cn("text-sm", alert ? "font-semibold text-red-700 dark:text-red-300" : "text-fg")}>
                    {notificationText(n.type, n.payload as Record<string, unknown>, t, locale)}
                  </p>
                  <p className="mt-1 text-xs text-subtle">{formatDateTime(n.created_at, locale)}</p>
                </div>
                <div className="flex shrink-0 items-start gap-2">
                  {n.link ? (
                    <Link href={n.link} className="text-sm font-semibold text-accent-text hover:underline">
                      {t.notificationsPage.open}
                    </Link>
                  ) : null}
                  {!n.read_at ? (
                    <form action={markNotificationsRead}>
                      <input type="hidden" name="id" value={n.id} />
                      <button type="submit" className="rounded-lg p-1 text-subtle hover:bg-surface-2 hover:text-fg" aria-label={t.notificationsPage.markAll}>
                        <CheckCheck className="size-4" />
                      </button>
                    </form>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
