"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Bell, ChevronDown, LayoutDashboard, LogOut, Menu, Settings, ShieldCheck, X } from "lucide-react";
import { signOut } from "@/actions/auth";
import { useI18n } from "@/lib/i18n/client";
import { cn } from "@/lib/cn";
import type { UserRole } from "@/lib/types";
import { buttonClass } from "@/components/ui/button";
import { Logo } from "./logo";
import { LocaleSwitcher } from "./locale-switcher";
import { ThemeToggle } from "./theme-toggle";

export type HeaderUser = { name: string; email: string; role: UserRole; dashboard: string } | null;

export function HeaderClient({ user, unread }: { user: HeaderUser; unread: number }) {
  const { t } = useI18n();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Закрываем мобильное меню при переходе
  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setOpen(false);
  }

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  const nav = [
    { href: "/", label: t.nav.home },
    { href: "/catalog", label: t.nav.catalog },
    { href: "/for-stores", label: t.nav.forStores },
    { href: "/volunteers", label: t.nav.volunteers },
    { href: "/organizations", label: t.nav.organizations },
    { href: "/about", label: t.nav.about },
  ];

  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`));

  return (
    <header
      className={cn(
        "sticky top-0 z-40 border-b transition-[background,border-color,box-shadow] duration-300",
        scrolled || open ? "border-line bg-bg/85 shadow-soft backdrop-blur-xl" : "border-transparent bg-bg/60 backdrop-blur-md",
      )}
    >
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-surface focus:px-3 focus:py-2">
        {t.nav.skipToContent}
      </a>
      <div className="container-page flex h-16 items-center gap-4 lg:h-[4.5rem]">
        <Logo name={t.brand.name} tagline={t.brand.tagline} className="shrink-0" />

        <nav aria-label={t.nav.menu} className="ml-2 hidden items-center xl:flex">
          {nav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive(item.href) ? "page" : undefined}
              className={cn(
                "whitespace-nowrap rounded-lg px-2.5 py-2 text-sm font-medium transition-colors 2xl:px-3",
                isActive(item.href) ? "bg-accent-soft text-accent-text" : "text-muted hover:bg-surface-2 hover:text-fg",
              )}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
          <LocaleSwitcher className="hidden sm:flex" />
          <ThemeToggle className="hidden sm:grid" />
          {user ? (
            <>
              <Link
                href="/dashboard/notifications"
                className="relative grid size-9 place-items-center rounded-xl text-muted transition hover:bg-surface-2 hover:text-fg"
                aria-label={`${t.nav.notifications}${unread ? ` (${unread})` : ""}`}
              >
                <Bell className="size-[18px]" />
                {unread > 0 ? (
                  <span className="absolute -right-0.5 -top-0.5 grid min-w-[1.15rem] place-items-center rounded-full bg-red-500 px-1 text-[0.65rem] font-bold leading-[1.15rem] text-white ring-2 ring-bg">
                    {unread > 99 ? "99+" : unread}
                  </span>
                ) : null}
              </Link>
              <UserMenu user={user} />
            </>
          ) : (
            <div className="hidden items-center gap-2 sm:flex">
              <Link href="/login" className={buttonClass("ghost", "sm")}>
                {t.nav.login}
              </Link>
              <Link href="/register" className={buttonClass("primary", "sm")}>
                {t.nav.register}
              </Link>
            </div>
          )}
          <button
            type="button"
            className="grid size-9 place-items-center rounded-xl text-fg transition hover:bg-surface-2 xl:hidden"
            aria-expanded={open}
            aria-controls="mobile-nav"
            aria-label={open ? t.nav.closeMenu : t.nav.menu}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </div>

      {open ? (
        <div id="mobile-nav" className="animate-fade-in border-t border-line bg-bg xl:hidden">
          <nav className="container-page flex max-h-[calc(100dvh-4rem)] flex-col gap-1 overflow-y-auto py-4" aria-label={t.nav.menu}>
            {nav.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive(item.href) ? "page" : undefined}
                className={cn(
                  "rounded-xl px-4 py-3 text-base font-medium",
                  isActive(item.href) ? "bg-accent-soft text-accent-text" : "text-fg hover:bg-surface-2",
                )}
              >
                {item.label}
              </Link>
            ))}
            <Link href="/map" className="rounded-xl px-4 py-3 text-base font-medium text-fg hover:bg-surface-2">
              {t.nav.map}
            </Link>
            <div className="mt-3 flex items-center justify-between gap-3 border-t border-line px-1 pt-4">
              <LocaleSwitcher />
              <ThemeToggle />
            </div>
            {!user ? (
              <div className="mt-3 grid grid-cols-2 gap-2">
                <Link href="/login" className={buttonClass("secondary", "md")}>
                  {t.nav.login}
                </Link>
                <Link href="/register" className={buttonClass("primary", "md")}>
                  {t.nav.register}
                </Link>
              </div>
            ) : (
              <Link href={user.dashboard} className={cn(buttonClass("primary", "md"), "mt-3")}>
                {t.nav.dashboard}
              </Link>
            )}
          </nav>
        </div>
      ) : null}
    </header>
  );
}

function UserMenu({ user }: { user: NonNullable<HeaderUser> }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const initials =
    user.name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase())
      .join("") || user.email[0]?.toUpperCase();

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="menu"
        className="flex items-center gap-1.5 rounded-xl py-1 pl-1 pr-1.5 transition hover:bg-surface-2"
      >
        <span className="grid size-8 place-items-center rounded-lg bg-gradient-to-br from-brand-400 to-brand-600 text-xs font-bold text-white">
          {initials}
        </span>
        <ChevronDown className={cn("hidden size-4 text-subtle transition sm:block", open && "rotate-180")} />
      </button>
      {open ? (
        <div role="menu" className="animate-fade-in absolute right-0 mt-2 w-64 overflow-hidden rounded-2xl border border-line bg-surface p-1.5 shadow-lift">
          <div className="px-3 py-2.5">
            <p className="truncate text-sm font-semibold text-fg">{user.name || user.email}</p>
            <p className="truncate text-xs text-subtle">{t.roles[user.role]}</p>
          </div>
          <div className="my-1 h-px bg-line" />
          <MenuLink href={user.dashboard} icon={user.role === "admin" ? ShieldCheck : LayoutDashboard} onSelect={() => setOpen(false)}>
            {user.role === "admin" ? t.nav.admin : t.nav.dashboard}
          </MenuLink>
          <MenuLink href="/dashboard/notifications" icon={Bell} onSelect={() => setOpen(false)}>
            {t.nav.notifications}
          </MenuLink>
          <MenuLink href="/dashboard/settings" icon={Settings} onSelect={() => setOpen(false)}>
            {t.nav.settings}
          </MenuLink>
          <div className="my-1 h-px bg-line" />
          <form action={signOut}>
            <button type="submit" role="menuitem" className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-red-600 transition hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-500/10">
              <LogOut className="size-4" />
              {t.nav.logout}
            </button>
          </form>
        </div>
      ) : null}
    </div>
  );
}

function MenuLink({
  href,
  icon: Icon,
  children,
  onSelect,
}: {
  href: string;
  icon: typeof Bell;
  children: React.ReactNode;
  onSelect: () => void;
}) {
  return (
    <Link href={href} role="menuitem" onClick={onSelect} className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-fg transition hover:bg-surface-2">
      <Icon className="size-4 text-subtle" />
      {children}
    </Link>
  );
}
