import Link from "next/link";
import { ArrowRight, BadgeCheck, Clock, MapPin, Package, ShieldCheck } from "lucide-react";
import type { CatalogProduct } from "@/lib/data/catalog";
import { cityName, type Locale } from "@/lib/constants";
import { formatDate, formatNumber, formatWindow } from "@/lib/format";
import type { Dictionary } from "@/lib/i18n";
import { localized } from "@/lib/content-i18n";
import { isTestProductId } from "@/lib/test-mode";
import { Badge } from "@/components/ui/badge";
import { CategoryIcon } from "@/components/ui/category-icon";
import { ExpiryBadge, StorageBadge } from "./badges";
import { ProductImage } from "./product-image";

export function ProductCard({
  product,
  t,
  locale,
  preload = false,
}: {
  product: CatalogProduct;
  t: Dictionary;
  locale: Locale;
  /** Загружать фото сразу: для первой карточки выше линии сгиба (LCP). */
  preload?: boolean;
}) {
  const category = product.category;
  const org = product.organization;
  const unit = t.units[product.unit as keyof Dictionary["units"]];
  const isTest = isTestProductId(product.id);

  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-soft transition duration-300 hover:-translate-y-1 hover:border-brand-300/60 hover:shadow-lift">
      <div className="relative aspect-[4/3] overflow-hidden bg-surface-2">
        <ProductImage
          path={product.photos[0]}
          alt={localized(product.title, locale)}
          preload={preload}
          className="transition duration-500 group-hover:scale-[1.04]"
        />
        <div className="absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-3">
          <ExpiryBadge date={product.expiry_date} t={t} solid />
          {isTest ? (
            <Badge tone="amber" className="bg-white/95 shadow-soft backdrop-blur dark:bg-navy-950/85">
              ТЕСТ
            </Badge>
          ) : null}
        </div>
        {category ? (
          <span className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-white/95 px-2.5 py-1 text-xs font-semibold text-navy-900 shadow-soft backdrop-blur dark:bg-navy-950/85 dark:text-white">
            <CategoryIcon name={category.icon} className="size-3.5 text-brand-600 dark:text-brand-400" />
            {locale === "uz" ? category.name_uz : category.name_ru}
          </span>
        ) : null}
      </div>

      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <h3 className="line-clamp-2 text-base font-bold leading-snug text-fg">
          <Link href={`/catalog/${product.id}`} className="after:absolute after:inset-0 focus-visible:outline-none">
            {localized(product.title, locale)}
          </Link>
        </h3>
        {org ? (
          <p className="mt-1 flex items-center gap-1 truncate text-sm text-muted">
            {localized(org.name, locale)}
            {org.status === "verified" ? <BadgeCheck className="size-4 shrink-0 text-brand-500" aria-label={t.card.verifiedStore} /> : null}
          </p>
        ) : null}

        <dl className="mt-4 grid gap-2 text-sm">
          <Row icon={<Package className="size-4" />} label={t.card.available}>
            <span className="font-semibold text-fg">
              {formatNumber(product.quantity_available, locale, 2)} {unit}
            </span>
            <span className="text-subtle">
              {" "}
              {t.card.of} {formatNumber(product.quantity, locale, 2)}
            </span>
          </Row>
          <Row icon={<Clock className="size-4" />} label={t.card.expires}>
            <span className="text-fg">{formatDate(product.expiry_date, locale)}</span>
          </Row>
          <Row icon={<MapPin className="size-4" />} label={t.common.city}>
            <span className="text-fg">{cityName(product.city, locale)}</span>
          </Row>
          <Row icon={<Clock className="size-4" />} label={t.card.pickup}>
            <span className="text-fg">{formatWindow(product.pickup_from, product.pickup_until, locale)}</span>
          </Row>
        </dl>

        <div className="mt-4 flex flex-wrap gap-1.5">
          <StorageBadge storage={product.storage} min={product.temp_min} max={product.temp_max} t={t} />
          {org?.status === "verified" ? (
            <Badge tone="green" icon={<BadgeCheck className="size-3.5" />}>
              {t.card.verifiedStore}
            </Badge>
          ) : null}
          {product.reviewed_at ? (
            <Badge tone="violet" icon={<ShieldCheck className="size-3.5" />}>
              {t.card.moderated}
            </Badge>
          ) : null}
        </div>

        <div className="mt-auto pt-5">
          <span className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-line-strong bg-surface py-2.5 text-sm font-semibold text-fg transition group-hover:border-brand-500 group-hover:bg-brand-500 group-hover:text-white dark:group-hover:text-navy-950">
            {t.card.details}
            <ArrowRight className="size-4 transition group-hover:translate-x-0.5" />
          </span>
        </div>
      </div>
    </article>
  );
}

function Row({ icon, label, children }: { icon: React.ReactNode; label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-2.5">
      <dt className="mt-0.5 text-subtle" title={label}>
        {icon}
        <span className="sr-only">{label}</span>
      </dt>
      <dd className="min-w-0 leading-snug">{children}</dd>
    </div>
  );
}
