"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { useSyncExternalStore } from "react";
import { useI18n } from "@/lib/i18n/client";
import { cn } from "@/lib/cn";

const subscribe = () => () => {};

export function ThemeToggle({ className }: { className?: string }) {
  const { resolvedTheme, setTheme } = useTheme();
  const { t } = useI18n();
  // На сервере тема неизвестна — рендерим нейтральную кнопку до гидрации
  const mounted = useSyncExternalStore(subscribe, () => true, () => false);
  const isDark = mounted && resolvedTheme === "dark";

  return (
    <button
      type="button"
      onClick={() => setTheme(isDark ? "light" : "dark")}
      aria-label={`${t.nav.theme}: ${isDark ? t.nav.themeLight : t.nav.themeDark}`}
      title={isDark ? t.nav.themeLight : t.nav.themeDark}
      className={cn("grid size-9 place-items-center rounded-xl text-muted transition hover:bg-surface-2 hover:text-fg", className)}
    >
      {isDark ? <Sun className="size-[18px]" /> : <Moon className="size-[18px]" />}
    </button>
  );
}
