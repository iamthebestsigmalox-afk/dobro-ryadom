import { LayoutGrid, MapPin, Search } from "lucide-react";
import { CITIES, type Locale } from "@/lib/constants";
import type { Dictionary } from "@/lib/i18n";
import type { Category } from "@/lib/types";

// Поиск без JavaScript: обычная GET-форма в каталог
export function SearchBar({ t, locale, categories }: { t: Dictionary; locale: Locale; categories: Category[] }) {
  const fieldWrap = "relative flex items-center";
  const control =
    "h-12 w-full appearance-none rounded-xl bg-transparent pl-10 pr-3 text-sm font-medium text-fg outline-none placeholder:text-subtle focus:bg-surface-2";
  return (
    <form
      action="/catalog"
      method="get"
      role="search"
      className="grid gap-1.5 rounded-2xl border border-line bg-surface p-2 shadow-lift sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr_auto]"
    >
      <label className={`${fieldWrap} sm:col-span-2 lg:col-span-1`}>
        <span className="sr-only">{t.common.search}</span>
        <Search className="pointer-events-none absolute left-3.5 size-4.5 text-subtle" aria-hidden />
        <input name="q" type="search" placeholder={t.home.searchPlaceholder} className={control} maxLength={80} />
      </label>
      <label className={`${fieldWrap} lg:border-l lg:border-line`}>
        <span className="sr-only">{t.common.city}</span>
        <MapPin className="pointer-events-none absolute left-3.5 size-4.5 text-subtle" aria-hidden />
        <select name="city" className={control} defaultValue="">
          <option value="">{t.common.allCities}</option>
          {CITIES.map((c) => (
            <option key={c.slug} value={c.slug}>
              {c[locale]}
            </option>
          ))}
        </select>
      </label>
      <label className={`${fieldWrap} lg:border-l lg:border-line`}>
        <span className="sr-only">{t.common.category}</span>
        <LayoutGrid className="pointer-events-none absolute left-3.5 size-4.5 text-subtle" aria-hidden />
        <select name="category" className={control} defaultValue="">
          <option value="">{t.common.allCategories}</option>
          {categories.map((c) => (
            <option key={c.id} value={c.slug}>
              {locale === "uz" ? c.name_uz : c.name_ru}
            </option>
          ))}
        </select>
      </label>
      <button
        type="submit"
        className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-brand-500 px-7 text-sm font-bold text-white shadow-glow transition hover:bg-brand-600 sm:col-span-2 lg:col-span-1 dark:text-navy-950 dark:hover:bg-brand-400"
      >
        <Search className="size-4" aria-hidden />
        {t.common.find}
      </button>
    </form>
  );
}
