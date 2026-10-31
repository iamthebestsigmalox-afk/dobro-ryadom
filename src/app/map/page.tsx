import type { Metadata } from "next";
import Link from "next/link";
import { List } from "lucide-react";
import { cityCenter, cityName } from "@/lib/constants";
import { getCategories, getMapPoints } from "@/lib/data/catalog";
import { formatDate, formatNumber } from "@/lib/format";
import { fmt } from "@/lib/i18n";
import { getI18n } from "@/lib/i18n/server";
import { localized } from "@/lib/content-i18n";
import { CatalogFilters } from "@/components/catalog/filters";
import { ExpiryBadge } from "@/components/catalog/badges";
import { buttonClass } from "@/components/ui/button";
import { PointsMap, type MapPoint } from "@/components/map";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.map.title, description: t.map.subtitle };
}

type SearchParams = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || undefined;

export default async function MapPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const sp = await searchParams;
  const { t, locale } = await getI18n();
  const city = one(sp.city);
  const category = one(sp.category);
  const [categories, products] = await Promise.all([getCategories(), getMapPoints({ city, category })]);

  const withCoords = products.filter((p) => p.lat !== null && p.lng !== null);
  const points: MapPoint[] = withCoords.map((p) => ({
    id: p.id,
    lat: p.lat!,
    lng: p.lng!,
    title: localized(p.title, locale),
    subtitle: `${localized(p.organization?.name, locale) ?? ""} · ${p.pickup_address}`,
    meta: `${formatNumber(p.quantity_available, locale, 2)} ${t.units[p.unit]} · ${t.card.expires} ${formatDate(p.expiry_date, locale)}`,
    href: `/catalog/${p.id}`,
    linkLabel: t.map.open,
    tone: p.storage === "ambient" ? "green" : "navy",
  }));
  const center = cityCenter(city ?? withCoords[0]?.city ?? "tashkent");

  return (
    <div className="pb-20">
      <section className="border-b border-line bg-bg-subtle">
        <div className="container-page py-10">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="text-3xl font-extrabold text-fg sm:text-4xl">{t.map.title}</h1>
              <p className="mt-2 max-w-2xl text-muted">{t.map.subtitle}</p>
            </div>
            <Link href="/catalog" className={buttonClass("secondary", "md")}>
              <List className="size-4" aria-hidden />
              {t.catalog.viewGrid}
            </Link>
          </div>
          <div className="mt-6">
            <CatalogFilters categories={categories} basePath="/map" />
          </div>
        </div>
      </section>

      <section className="container-page grid gap-6 pt-8 lg:grid-cols-[1fr_22rem]">
        <div className="h-[60vh] min-h-[420px] overflow-hidden rounded-3xl border border-line shadow-card lg:h-[calc(100dvh-14rem)]">
          <PointsMap points={points} center={center} zoom={12} />
        </div>
        <div className="space-y-3 lg:max-h-[calc(100dvh-14rem)] lg:overflow-y-auto lg:pr-1">
          <p className="text-sm font-medium text-muted">
            {fmt(t.map.offers, { n: products.length })}
            {withCoords.length < products.length ? ` · ${fmt(t.map.noCoords, { n: withCoords.length })}` : ""}
          </p>
          {products.map((p) => (
            <Link key={p.id} href={`/catalog/${p.id}`} className="block rounded-2xl border border-line bg-surface p-4 shadow-soft transition hover:border-brand-400 hover:shadow-card">
              <div className="flex items-start justify-between gap-3">
                <p className="font-semibold leading-snug text-fg">{localized(p.title, locale)}</p>
                <ExpiryBadge date={p.expiry_date} t={t} />
              </div>
              <p className="mt-1 text-sm text-muted">{localized(p.organization?.name, locale)}</p>
              <p className="mt-1 text-xs text-subtle">
                {cityName(p.city, locale)}, {p.pickup_address}
              </p>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
