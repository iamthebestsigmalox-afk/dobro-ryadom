import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export function StatCard({
  icon,
  value,
  label,
  className,
  accent = false,
}: {
  icon?: ReactNode;
  value: ReactNode;
  label: string;
  className?: string;
  accent?: boolean;
}) {
  return (
    <div
      className={cn(
        "rounded-2xl border p-5 shadow-soft",
        accent ? "border-transparent bg-navy-900 text-white dark:bg-brand-500/10 dark:border-brand-500/20" : "border-line bg-surface",
        className,
      )}
    >
      {icon ? (
        <div className={cn("mb-4 grid size-10 place-items-center rounded-xl", accent ? "bg-white/10 text-brand-300" : "bg-accent-soft text-accent-text")}>
          {icon}
        </div>
      ) : null}
      <p className={cn("font-display text-2xl font-extrabold tracking-tight sm:text-3xl", accent ? "text-white" : "text-fg")}>{value}</p>
      <p className={cn("mt-1 text-sm", accent ? "text-navy-200 dark:text-muted" : "text-muted")}>{label}</p>
    </div>
  );
}
