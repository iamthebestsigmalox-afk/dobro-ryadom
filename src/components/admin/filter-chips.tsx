import Link from "next/link";
import { cn } from "@/lib/cn";

export function FilterChips({ items, active }: { items: Array<{ key: string; label: string; href: string }>; active: string }) {
  return (
    <div className="-mx-4 flex gap-1.5 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
      {items.map((i) => (
        <Link
          key={i.key}
          href={i.href}
          className={cn(
            "shrink-0 rounded-full px-3.5 py-1.5 text-sm font-medium transition",
            active === i.key ? "bg-navy-900 text-white dark:bg-brand-500 dark:text-navy-950" : "bg-surface-2 text-muted hover:text-fg",
          )}
        >
          {i.label}
        </Link>
      ))}
    </div>
  );
}
