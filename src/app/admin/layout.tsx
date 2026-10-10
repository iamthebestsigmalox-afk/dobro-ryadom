import type { ReactNode } from "react";
import { requireRole } from "@/lib/auth";
import { getI18n } from "@/lib/i18n/server";
import { createClient } from "@/lib/supabase/server";
import { Sidebar } from "@/components/dashboard/sidebar";

export async function generateMetadata() {
  const { t } = await getI18n();
  return { title: t.admin.title, robots: { index: false } };
}

export default async function AdminLayout({ children }: { children: ReactNode }) {
  // Проверка роли на сервере; данные дополнительно защищены RLS и проверками is_admin() в RPC
  const user = await requireRole(["admin"], "/admin");
  const { t } = await getI18n();
  const supabase = await createClient();
  const head = { count: "exact" as const, head: true };
  const [orgs, products, complaints, volunteers, requests] = await Promise.all([
    supabase.from("organizations").select("id", head).eq("status", "pending"),
    supabase.from("products").select("id", head).eq("status", "pending_review"),
    supabase.from("complaints").select("id", head).in("status", ["open", "in_review"]),
    supabase.from("profiles").select("id", head).eq("role", "volunteer").eq("is_verified", false).eq("is_blocked", false),
    supabase.from("contact_requests").select("id", head).eq("status", "new"),
  ]);

  return (
    <div className="container-page grid flex-1 gap-6 py-6 sm:py-10 lg:grid-cols-[15rem_1fr] lg:gap-10">
      <Sidebar
        title={t.admin.title}
        subtitle={user.profile.full_name}
        items={[
          { href: "/admin", label: t.admin.overview, icon: "overview", exact: true },
          { href: "/admin/organizations", label: t.admin.organizations, icon: "org", badge: orgs.count ?? 0 },
          { href: "/admin/products", label: t.admin.products, icon: "moderation", badge: products.count ?? 0 },
          { href: "/admin/complaints", label: t.admin.complaints, icon: "complaints", badge: complaints.count ?? 0 },
          { href: "/admin/users", label: t.admin.users, icon: "users", badge: volunteers.count ?? 0 },
          { href: "/admin/categories", label: t.admin.categories, icon: "categories" },
          { href: "/admin/requests", label: t.admin.requests, icon: "requests", badge: requests.count ?? 0 },
          { href: "/admin/logs", label: t.admin.logs, icon: "logs" },
          { href: "/dashboard/notifications", label: t.dashboard.notifications, icon: "notifications" },
          { href: "/dashboard/settings", label: t.dashboard.settings, icon: "settings" },
        ]}
      />
      <div className="min-w-0 space-y-6">{children}</div>
    </div>
  );
}
