"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useTransition } from "react";
import { LoaderCircle, Search, SlidersHorizontal, X } from "lucide-react";
import { CITIES } from "@/lib/constants";
import { useI18n } from "@/lib/i18n/client";
import type { Category } from "@/lib/types";
import { cn } from "@/lib/cn";
import { inputClass, Select } from "@/components/ui/field";

// Фильтры каталога: состояние хранится в URL (ссылки можно сохранять и отправлять)
export function CatalogFilters({ categories, basePath = "/catalog" }: { categories: Category[]; basePath?: string }) {
  const { t, locale } = useI18n();
  const router = useRouter();
  const params = useSearchParams();
  const [pending, startTransition] = useTransition();

  const update = (patch: Record<string, string>) => {
    const next = new URLSearchParams(params.toString());
    Object.entries(patch).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
    next.delete("page");
    startTransition(() => router.push(`${basePath}${next.toString() ? `?${next}` : ""}`, { scroll: false }));
  };

  const active = ["q", "city", "category", "storage", "expires"].some((k) => params.get(k));

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        update({ q: String(fd.get("q") ?? "").trim() });
      }}
      className="space-y-3"
      role="search"
    >
      <div className="flex gap-2">
        <label className="relative flex-1">
          <span className="sr-only">{t.common.search}</span>
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4.5 -translate-y-1/2 text-subtle" aria-hidden />
          <input
            key={params.get("q") ?? ""}
            name="q"
            type="search"
            defaultValue={params.get("q") ?? ""}
            placeholder={t.catalog.searchPlaceholder}
            maxLength={80}
            className={cn(inputClass, "h-12 pl-11")}
          />
        </label>
        <button
          type="submit"
          className="inline-flex h-12 items-center gap-2 rounded-xl bg-brand-500 px-5 text-sm font-bold text-white transition hover:bg-brand-600 dark:text-navy-950"
        >
          {pending ? <LoaderCircle className="size-4 animate-spin" /> : <Search className="size-4" />}
          <span className="hidden sm:inline">{t.common.find}</span>
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <span className="mr-1 hidden items-center gap-1.5 text-sm font-semibold text-muted md:inline-flex">
          <SlidersHorizontal className="size-4" aria-hidden />
          {t.catalog.filters}
        </span>
        <FilterSelect label={t.common.city} value={params.get("city") ?? ""} onChange={(v) => update({ city: v })}>
          <option value="">{t.common.allCities}</option>
          {CITIES.map((c) => (
            <option key={c.slug} value={c.slug}>
              {c[locale]}
            </option>
          ))}
        </FilterSelect>
        <FilterSelect label={t.common.category} value={params.get("category") ?? ""} onChange={(v) => update({ category: v })}>
          <option value="">{t.common.allCategories}</option>
          {categories.map((c) => (
            <option key={c.id} value={c.slug}>
              {locale === "uz" ? c.name_uz : c.name_ru}
            </option>
          ))}
        </FilterSelect>
        <FilterSelect label={t.catalog.storage} value={params.get("storage") ?? ""} onChange={(v) => update({ storage: v })}>
          <option value="">
            {t.catalog.storage}: {t.catalog.anyStorage}
          </option>
          <option value="ambient">{t.storage.ambient}</option>
          <option value="chilled">{t.storage.chilled}</option>
          <option value="frozen">{t.storage.frozen}</option>
        </FilterSelect>
        <FilterSelect label={t.catalog.expiresWithin} value={params.get("expires") ?? ""} onChange={(v) => update({ expires: v })}>
          <option value="">
            {t.catalog.expiresWithin}: {t.catalog.expiresAny}
          </option>
          <option value="today">{t.catalog.expiresToday}</option>
          <option value="1">{t.catalog.expires1}</option>
          <option value="3">{t.catalog.expires3}</option>
          <option value="7">{t.catalog.expires7}</option>
        </FilterSelect>
        <div className="ml-auto flex items-center gap-2">
          <FilterSelect label={t.catalog.sort} value={params.get("sort") ?? ""} onChange={(v) => update({ sort: v })}>
            <option value="">{t.catalog.sortExpiry}</option>
            <option value="newest">{t.catalog.sortNewest}</option>
            <option value="quantity">{t.catalog.sortQuantity}</option>
          </FilterSelect>
          {active ? (
            <button
              type="button"
              onClick={() => startTransition(() => router.push(basePath, { scroll: false }))}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl px-3 text-sm font-semibold text-muted transition hover:bg-surface-2 hover:text-fg"
            >
              <X className="size-4" aria-hidden />
              {t.catalog.resetFilters}
            </button>
          ) : null}
        </div>
      </div>
    </form>
  );
}

function FilterSelect({
  label,
  value,
  onChange,
  children,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  children: React.ReactNode;
}) {
  return (
    <label>
      <span className="sr-only">{label}</span>
      <Select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={cn("h-10 w-auto min-w-36 rounded-xl py-0 text-sm font-medium", value && "border-brand-400 bg-accent-soft text-accent-text")}
      >
        {children}
      </Select>
    </label>
  );
}
