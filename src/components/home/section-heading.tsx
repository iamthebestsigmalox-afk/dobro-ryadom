import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export function SectionHeading({
  eyebrow,
  title,
  subtitle,
  action,
  align = "left",
  className,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  action?: ReactNode;
  align?: "left" | "center";
  className?: string;
}) {
  return (
    <div className={cn("mb-10 flex flex-col gap-4 sm:mb-12", align === "center" ? "items-center text-center" : "sm:flex-row sm:items-end sm:justify-between", className)}>
      <div className={cn("max-w-2xl", align === "center" && "mx-auto")}>
        {eyebrow ? <p className="mb-3 text-xs font-bold uppercase tracking-[0.16em] text-accent-text">{eyebrow}</p> : null}
        <h2 className="text-3xl font-extrabold text-fg sm:text-4xl">{title}</h2>
        {subtitle ? <p className="mt-3 text-base leading-relaxed text-muted sm:text-lg">{subtitle}</p> : null}
      </div>
      {action}
    </div>
  );
}
