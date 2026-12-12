import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

// Единый визуальный блок настроек: используется на странице профиля
// и в форме организации, чтобы карточки выглядели одинаково.
export function SettingsSection({
  icon: Icon,
  title,
  description,
  children,
  className,
}: {
  icon?: LucideIcon;
  title: string;
  description?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("overflow-hidden rounded-2xl border border-line bg-surface shadow-soft", className)}>
      <div className="flex items-start gap-3 border-b border-line bg-surface-2/50 px-4 py-4 sm:px-6">
        {Icon ? (
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-accent-soft text-accent-text">
            <Icon className="size-5" aria-hidden />
          </span>
        ) : null}
        <div className="min-w-0">
          <h2 className="text-base font-bold text-fg">{title}</h2>
          {description ? <p className="mt-0.5 text-sm text-muted">{description}</p> : null}
        </div>
      </div>
      <div className="p-4 sm:p-6">{children}</div>
    </section>
  );
}
