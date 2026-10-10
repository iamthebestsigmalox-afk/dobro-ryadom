"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bell,
  Boxes,
  Building2,
  ClipboardList,
  Flag,
  History,
  Inbox,
  LayoutDashboard,
  PackagePlus,
  ScrollText,
  Settings,
  ShieldCheck,
  Tags,
  Truck,
  Users,
} from "lucide-react";
import { cn } from "@/lib/cn";

const ICONS = {
  overview: LayoutDashboard,
  products: Boxes,
  newProduct: PackagePlus,
  reservations: ClipboardList,
  history: History,
  org: Building2,
  notifications: Bell,
  settings: Settings,
  tasks: Truck,
  moderation: ShieldCheck,
  complaints: Flag,
  categories: Tags,
  users: Users,
  logs: ScrollText,
  requests: Inbox,
};

export type SidebarItem = { href: string; label: string; icon: keyof typeof ICONS; badge?: number; exact?: boolean };

export function Sidebar({ title, subtitle, items }: { title: string; subtitle?: string; items: SidebarItem[] }) {
  const pathname = usePathname();
  const isActive = (item: SidebarItem) => (item.exact ? pathname === item.href : pathname === item.href || pathname.startsWith(`${item.href}/`));

  return (
    <aside className="lg:sticky lg:top-24 lg:self-start">
      <div className="mb-3 hidden px-3 lg:block">
        <p className="truncate text-sm font-bold text-fg">{title}</p>
        {subtitle ? <p className="truncate text-xs text-subtle">{subtitle}</p> : null}
      </div>
      <nav className="-mx-4 flex gap-1 overflow-x-auto px-4 pb-2 lg:mx-0 lg:flex-col lg:overflow-visible lg:px-0 lg:pb-0">
        {items.map((item) => {
          const Icon = ICONS[item.icon];
          const active = isActive(item);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex shrink-0 items-center gap-2.5 whitespace-nowrap rounded-xl px-3 py-2.5 text-sm font-medium transition",
                active ? "bg-navy-900 text-white shadow-soft dark:bg-brand-500 dark:text-navy-950" : "text-muted hover:bg-surface-2 hover:text-fg",
              )}
            >
              <Icon className="size-4.5" aria-hidden />
              <span className="flex-1">{item.label}</span>
              {item.badge ? (
                <span className={cn("rounded-full px-2 py-0.5 text-[0.7rem] font-bold", active ? "bg-white/20" : "bg-red-500 text-white")}>{item.badge}</span>
              ) : null}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
