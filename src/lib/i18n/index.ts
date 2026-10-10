import { ru, type Dictionary } from "./dictionaries/ru";
import { uz } from "./dictionaries/uz";
import { DEFAULT_LOCALE, LOCALES, type Locale } from "@/lib/constants";

export type { Dictionary };

const dictionaries: Record<Locale, Dictionary> = { ru, uz };

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && (LOCALES as readonly string[]).includes(value);
}

export function dictionaryFor(locale: Locale): Dictionary {
  return dictionaries[locale] ?? dictionaries[DEFAULT_LOCALE];
}

// Подстановка параметров: fmt("Осталось {n} дн.", { n: 3 })
export function fmt(template: string, vars: Record<string, string | number | null | undefined> = {}): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => {
    const value = vars[key];
    return value === null || value === undefined ? "" : String(value);
  });
}

export function intlLocale(locale: Locale): string {
  return locale === "uz" ? "uz-Latn-UZ" : "ru-RU";
}
