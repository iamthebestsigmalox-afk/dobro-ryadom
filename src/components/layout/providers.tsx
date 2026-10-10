"use client";

import { ThemeProvider } from "next-themes";
import type { ReactNode } from "react";
import { I18nProvider } from "@/lib/i18n/client";
import type { Dictionary } from "@/lib/i18n";
import type { Locale } from "@/lib/constants";

export function Providers({ locale, t, children }: { locale: Locale; t: Dictionary; children: ReactNode }) {
  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
      <I18nProvider locale={locale} t={t}>
        {children}
      </I18nProvider>
    </ThemeProvider>
  );
}
