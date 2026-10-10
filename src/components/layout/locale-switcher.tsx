"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { setLocale } from "@/actions/locale";
import { useI18n } from "@/lib/i18n/client";
import { cn } from "@/lib/cn";
import { LOCALES } from "@/lib/constants";

export function LocaleSwitcher({ className }: { className?: string }) {
  const { locale, t } = useI18n();
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <div role="group" aria-label={t.nav.language} className={cn("flex rounded-xl border border-line bg-surface-2 p-0.5", pending && "opacity-60", className)}>
      {LOCALES.map((l) => (
        <button
          key={l}
          type="button"
          aria-pressed={l === locale}
          disabled={pending}
          onClick={() =>
            startTransition(async () => {
              await setLocale(l);
              router.refresh();
            })
          }
          className={cn(
            "rounded-[0.6rem] px-2.5 py-1 text-xs font-bold uppercase tracking-wide transition",
            l === locale ? "bg-surface text-fg shadow-soft" : "text-subtle hover:text-fg",
          )}
        >
          {l === "ru" ? "Рус" : "O‘zb"}
        </button>
      ))}
    </div>
  );
}
