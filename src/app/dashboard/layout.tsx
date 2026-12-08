import type { ReactNode } from "react";
import { requireUser } from "@/lib/auth";
import { getI18n } from "@/lib/i18n/server";
import { createClient } from "@/lib/supabase/server";
import { Alert } from "@/components/ui/alert";
import { Sidebar, type SidebarItem } from "@/components/dashboard/sidebar";
import { localized } from "@/lib/content-i18n";

export async function generateMetadata() {
  const { t } = await getI18n();
  return { title: { default: t.nav.dashboard, template: `%s — ${t.brand.name}` }, robots: { index: false } };
}

export default async function DashboardLayout({ children }: { children: ReactNode }) {
  const user = await requireUser("/dashboard");
  const { t, locale } = await getI18n();
  const supabase = await createClient();
  const { count: unread } = await supabase
    .from("notifications")
    .select("id", { count: "exact", head: true })
    .eq("user_id", user.id)
    .is("read_at", null);

  const role = user.profile.role;
  let items: SidebarItem[] = [];
  if (role === "donor") {
    items = [
      { href: "/dashboard/store", label: t.dashboard.overview, icon: "overview", exact: true },
      { href: "/dashboard/store/products", label: t.dashboard.products, icon: "products", exact: true },
      { href: "/dashboard/store/products/new", label: t.dashboard.newProduct, icon: "newProduct" },
      { href: "/dashboard/store/reservations", label: t.dashboard.reservations, icon: "reservations" },
      { href: "/dashboard/store/history", label: t.dashboard.history, icon: "history" },
      { href: "/dashboard/store/profile", label: t.dashboard.orgProfile, icon: "org" },
    ];
  } else if (role === "recipient") {
    items = [
      { href: "/dashboard/recipient", label: t.dashboard.overview, icon: "overview", exact: true },
      { href: "/dashboard/store/products", label: t.dashboard.myProducts, icon: "products", exact: true },
      { href: "/dashboard/store/products/new", label: t.dashboard.newProduct, icon: "newProduct" },
      { href: "/dashboard/store/reservations", label: t.dashboard.incomingReservations, icon: "reservations" },
      { href: "/dashboard/recipient/reservations", label: t.dashboard.reservations, icon: "reservations" },
      { href: "/dashboard/recipient/history", label: t.dashboard.history, icon: "history" },
      { href: "/dashboard/recipient/profile", label: t.dashboard.orgProfile, icon: "org" },
    ];
  } else if (role === "volunteer") {
    items = [{ href: "/dashboard/volunteer", label: t.dashboard.tasks, icon: "tasks" }];
  } else if (role === "admin") {
    items = [{ href: "/admin", label: t.nav.admin, icon: "moderation" }];
  }
  items.push(
    { href: "/dashboard/notifications", label: t.dashboard.notifications, icon: "notifications", badge: unread ?? 0 },
    { href: "/dashboard/settings", label: t.dashboard.settings, icon: "settings" },
  );

  return (
    <div className="container-page grid flex-1 gap-6 py-6 sm:py-10 lg:grid-cols-[15rem_1fr] lg:gap-10">
      <Sidebar title={localized(user.org?.name, locale) ?? user.profile.full_name} subtitle={t.roles[role]} items={items} />
      <div className="min-w-0 space-y-6">
        {user.profile.is_blocked ? <Alert tone="danger">{t.dashboard.blocked}</Alert> : null}
        {children}
      </div>
    </div>
  );
}
