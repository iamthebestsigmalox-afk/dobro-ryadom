import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export type Tone = "neutral" | "green" | "amber" | "red" | "blue" | "navy" | "violet";

const tones: Record<Tone, string> = {
  neutral: "bg-surface-2 text-muted ring-line",
  green: "bg-brand-50 text-brand-700 ring-brand-200 dark:bg-brand-500/12 dark:text-brand-300 dark:ring-brand-500/25",
  amber: "bg-amber-50 text-amber-800 ring-amber-200 dark:bg-amber-400/10 dark:text-amber-300 dark:ring-amber-400/25",
  red: "bg-red-50 text-red-700 ring-red-200 dark:bg-red-500/10 dark:text-red-300 dark:ring-red-500/25",
  blue: "bg-sky-50 text-sky-700 ring-sky-200 dark:bg-sky-400/10 dark:text-sky-300 dark:ring-sky-400/25",
  navy: "bg-navy-900 text-white ring-navy-900 dark:bg-white dark:text-navy-950 dark:ring-white",
  violet: "bg-violet-50 text-violet-700 ring-violet-200 dark:bg-violet-400/10 dark:text-violet-300 dark:ring-violet-400/25",
};

export function Badge({
  tone = "neutral",
  icon,
  children,
  className,
  title,
}: {
  tone?: Tone;
  icon?: ReactNode;
  children: ReactNode;
  className?: string;
  title?: string;
}) {
  return (
    <span
      title={title}
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset whitespace-nowrap",
        tones[tone],
        className,
      )}
    >
      {icon}
      {children}
    </span>
  );
}
