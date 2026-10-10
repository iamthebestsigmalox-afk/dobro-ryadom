import type { Metadata } from "next";
import Link from "next/link";
import { Map as MapIcon, SearchX } from "lucide-react";
import { getI18n } from "@/lib/i18n/server";
import { fmt } from "@/lib/i18n";
import { getCategories, searchProducts } from "@/lib/data/catalog";
import { ProductCard } from "@/components/catalog/product-card";
import { CatalogFilters } from "@/components/catalog/filters";
import { EmptyState } from "@/components/ui/empty-state";
import { Pagination } from "@/components/ui/pagination";
import { buttonClass } from "@/components/ui/button";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.catalog.title, description: t.catalog.subtitle };
}

type SearchParams = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || undefined;

export default async function CatalogPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const sp = await searchParams;
  const { t, locale } = await getI18n();
  const filters = {
    q: one(sp.q),
    city: one(sp.city),
    category: one(sp.category),
    storage: one(sp.storage),
    expires: one(sp.expires),
    sort: one(sp.sort),
    page: Number(one(sp.page) ?? 1) || 1,
  };
  const [categories, result] = await Promise.all([getCategories(), searchProducts(filters)]);
  const mapParams = new URLSearchParams();
  if (filters.city) mapParams.set("city", filters.city);
  if (filters.category) mapParams.set("category", filters.category);
  const mapHref = `/map${mapParams.size ? `?${mapParams}` : ""}`;

  return (
    <div className="pb-24">
      <section className="border-b border-line bg-bg-subtle">
        <div className="container-page py-10 sm:py-14">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="text-3xl font-extrabold text-fg sm:text-5xl">{t.catalog.title}</h1>
              <p className="mt-3 max-w-2xl text-base text-muted sm:text-lg">{t.catalog.subtitle}</p>
            </div>
            <Link href={mapHref} className={buttonClass("secondary", "md")}>
              <MapIcon className="size-4" aria-hidden />
              {t.catalog.viewMap}
            </Link>
          </div>
          <div className="mt-8">
            <CatalogFilters categories={categories} />
          </div>
        </div>
      </section>

      <section className="container-page pt-8">
        <p className="mb-6 text-sm font-medium text-muted" aria-live="polite">
          {fmt(t.catalog.results, { n: result.total })}
        </p>
        {result.items.length === 0 ? (
          <EmptyState
            icon={<SearchX className="size-6" />}
            title={t.catalog.empty}
            text={t.catalog.emptyHint}
            action={
              <Link href="/catalog" className={buttonClass("secondary", "md")}>
                {t.catalog.resetFilters}
              </Link>
            }
          />
        ) : (
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {result.items.map((p) => (
              <li key={p.id}>
                <ProductCard product={p} t={t} locale={locale} />
              </li>
            ))}
          </ul>
        )}
        <div className="mt-12">
          <Pagination
            page={result.page}
            pages={result.pages}
            basePath="/catalog"
            params={{ q: filters.q, city: filters.city, category: filters.category, storage: filters.storage, expires: filters.expires, sort: filters.sort }}
            t={t}
          />
        </div>
      </section>
    </div>
  );
}
