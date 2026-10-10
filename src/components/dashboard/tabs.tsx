import Link from "next/link";
import { cn } from "@/lib/cn";

export function Tabs({ tabs, active }: { tabs: Array<{ key: string; label: string; href: string; count?: number }>; active: string }) {
  return (
    <div className="flex gap-1 overflow-x-auto rounded-2xl border border-line bg-surface-2 p-1">
      {tabs.map((tab) => (
        <Link
          key={tab.key}
          href={tab.href}
          aria-current={tab.key === active ? "page" : undefined}
          className={cn(
            "flex shrink-0 items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition",
            tab.key === active ? "bg-surface text-fg shadow-soft" : "text-muted hover:text-fg",
          )}
        >
          {tab.label}
          {tab.count !== undefined ? (
            <span className={cn("rounded-full px-2 py-0.5 text-xs", tab.key === active ? "bg-accent-soft text-accent-text" : "bg-surface text-subtle")}>{tab.count}</span>
          ) : null}
        </Link>
      ))}
    </div>
  );
}
