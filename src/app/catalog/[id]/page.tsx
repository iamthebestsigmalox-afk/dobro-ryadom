import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  AlertTriangle,
  BadgeCheck,
  Building2,
  CalendarClock,
  ChevronRight,
  Clock,
  Lock,
  MapPin,
  Package,
  Phone,
  ShieldCheck,
  Thermometer,
} from "lucide-react";
import { getSessionUser } from "@/lib/auth";
import { cityName } from "@/lib/constants";
import { localized, localizedAllergens } from "@/lib/content-i18n";
import { getProduct } from "@/lib/data/catalog";
import { formatDate, formatDateTime, formatNumber, formatWindow, temperatureLabel, toDateTimeLocal } from "@/lib/format";
import { fmt } from "@/lib/i18n";
import { getI18n } from "@/lib/i18n/server";
import { createClient } from "@/lib/supabase/server";
import { isTestProductId } from "@/lib/test-mode";
import { Alert } from "@/components/ui/alert";
import { buttonClass } from "@/components/ui/button";
import { CategoryIcon } from "@/components/ui/category-icon";
import { StatusBadge } from "@/components/ui/status-badge";
import { ExpiryBadge, StorageBadge } from "@/components/catalog/badges";
import { BookingForm } from "@/components/catalog/booking-form";
import { ComplaintForm } from "@/components/catalog/complaint-form";
import { Gallery } from "@/components/catalog/gallery";
import { PointsMap } from "@/components/map";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const [{ locale }, product] = await Promise.all([getI18n(), getProduct(id)]);
  return product ? { title: localized(product.title, locale), description: localized(product.description, locale)?.slice(0, 160) } : {};
}

const ACTIVE = ["pending", "confirmed", "in_transit", "delivered"];

export default async function ProductPage({ params }: Props) {
  const { id } = await params;
  const [{ t, locale }, product, user] = await Promise.all([getI18n(), getProduct(id), getSessionUser()]);
  if (!product) notFound();

  const supabase = await createClient();
  const isTestProduct = isTestProductId(product.id);
  const org = product.organization;
  const category = product.category;
  const unit = t.units[product.unit as keyof typeof t.units];
  const isOwner = Boolean(user?.org && user.org.id === product.organization_id);
  const isAvailable = product.status === "published";

  // Состояние бронирования для организации-получателя
  let myReservation: { id: string; status: string; quantity: number } | null = null;
  let activeCount = 0;
  let donorContacts: { contact_name: string; contact_phone: string; contact_email: string | null } | null = null;
  if (user?.profile.role === "recipient" && user.org) {
    const [{ data: mine }, { count }] = await Promise.all([
      supabase
        .from("reservations")
        .select("id, status, quantity")
        .eq("product_id", product.id)
        .eq("recipient_org_id", user.org.id)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle(),
      supabase.from("reservations").select("id", { count: "exact", head: true }).eq("recipient_org_id", user.org.id).in("status", ACTIVE as never),
    ]);
    myReservation = mine;
    activeCount = count ?? 0;
    // Контакты донора видны по RLS только после подтверждения брони
    const { data: contacts } = await supabase
      .from("organization_private")
      .select("contact_name, contact_phone, contact_email")
      .eq("organization_id", product.organization_id)
      .maybeSingle();
    donorContacts = contacts;
  }

  const now = new Date();
  const minPickup = toDateTimeLocal(new Date(Math.max(now.getTime() + 15 * 60_000, new Date(product.pickup_from).getTime())));
  const maxPickup = toDateTimeLocal(product.pickup_until);
  const temp = temperatureLabel(product.storage, product.temp_min, product.temp_max);
  const point = product.lat && product.lng ? { lat: product.lat, lng: product.lng } : null;

  const info: Array<{ label: string; value: React.ReactNode }> = [
    { label: t.product.category, value: category ? (locale === "uz" ? category.name_uz : category.name_ru) : "—" },
    { label: t.product.quantity, value: `${formatNumber(product.quantity, locale, 2)} ${unit}` },
    { label: t.product.available, value: <strong className="text-fg">{`${formatNumber(product.quantity_available, locale, 2)} ${unit}`}</strong> },
    ...(product.weight_kg ? [{ label: t.product.weight, value: `≈ ${formatNumber(product.weight_kg, locale, 1)} ${t.units.kg}` }] : []),
    ...(product.boxes_count ? [{ label: t.product.boxes, value: String(product.boxes_count) }] : []),
  ];

  const safety: Array<{ label: string; value: React.ReactNode }> = [
    { label: t.product.expiryDate, value: `${t.expiryKind[product.expiry_kind]}: ${formatDate(product.expiry_date, locale)}` },
    ...(product.production_date ? [{ label: t.product.productionDate, value: formatDate(product.production_date, locale) }] : []),
    { label: t.product.storage, value: `${t.storage[product.storage]}${temp ? ` · ${temp}` : ""}` },
    { label: t.product.packaging, value: product.packaging_intact ? t.common.yes : t.common.no },
    { label: t.product.labeling, value: product.labeling_present ? t.common.yes : t.common.no },
    { label: t.product.storageConfirmed, value: product.storage_confirmed ? t.common.yes : t.common.no },
    ...(product.allergens ? [{ label: t.product.allergens, value: localizedAllergens(product.allergens, locale) }] : []),
  ];

  return (
    <div className="container-page pb-24 pt-6 sm:pt-10">
      <nav aria-label="breadcrumbs" className="mb-6 flex items-center gap-1.5 text-sm text-muted">
        <Link href="/catalog" className="hover:text-fg">
          {t.product.breadcrumbs}
        </Link>
        {category ? (
          <>
            <ChevronRight className="size-4" aria-hidden />
            <Link href={`/catalog?category=${category.slug}`} className="hover:text-fg">
              {locale === "uz" ? category.name_uz : category.name_ru}
            </Link>
          </>
        ) : null}
        <ChevronRight className="size-4" aria-hidden />
        <span className="truncate text-fg">{localized(product.title, locale)}</span>
      </nav>

      {isTestProduct ? (
        <Alert tone="warning" className="mb-6" title="Тестовый товар">
          Демонстрационные данные из локального набора. В production Supabase ничего не записывается;
          бронирование и жалобы для тестовых товаров отключены.
        </Alert>
      ) : null}

      <div className="grid gap-10 lg:grid-cols-[1.25fr_1fr]">
        <div className="space-y-8">
          <Gallery photos={product.photos.length ? product.photos : [""]} title={localized(product.title, locale)} />

          <section>
            <h2 className="mb-3 text-lg font-bold text-fg">{t.product.description}</h2>
            <p className="whitespace-pre-line leading-relaxed text-muted">{localized(product.description, locale) || t.product.noDescription}</p>
          </section>

          <section className="rounded-2xl border border-line bg-surface p-5 shadow-soft sm:p-6">
            <h2 className="mb-4 flex items-center gap-2 text-lg font-bold text-fg">
              <ShieldCheck className="size-5 text-brand-500" aria-hidden />
              {t.product.safety}
            </h2>
            <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
              {safety.map((row) => (
                <div key={row.label} className="border-b border-line pb-3">
                  <dt className="text-xs font-medium uppercase tracking-wide text-subtle">{row.label}</dt>
                  <dd className="mt-1 text-sm text-fg">{row.value}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-5 space-y-3">
              {product.storage !== "ambient" ? (
                <Alert tone="info" title={t.product.coldWarning}>
                  {t.storageHint[product.storage]}
                </Alert>
              ) : null}
              <Alert tone="warning">{t.product.safetyWarning}</Alert>
            </div>
          </section>

          <section className="rounded-2xl border border-line bg-surface p-5 shadow-soft sm:p-6">
            <h2 className="mb-4 flex items-center gap-2 text-lg font-bold text-fg">
              <MapPin className="size-5 text-brand-500" aria-hidden />
              {t.product.pickup}
            </h2>
            <dl className="grid gap-4 sm:grid-cols-2">
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-subtle">{t.product.pickupWindow}</dt>
                <dd className="mt-1 text-sm text-fg">{formatWindow(product.pickup_from, product.pickup_until, locale)}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-subtle">{t.product.pickupAddress}</dt>
                <dd className="mt-1 text-sm text-fg">
                  {cityName(product.city, locale)}, {product.pickup_address}
                </dd>
              </div>
              {product.pickup_notes ? (
                <div className="sm:col-span-2">
                  <dt className="text-xs font-medium uppercase tracking-wide text-subtle">{t.product.pickupNotes}</dt>
                  <dd className="mt-1 text-sm text-fg">{product.pickup_notes}</dd>
                </div>
              ) : null}
            </dl>
            {point ? (
              <div className="mt-5 h-72 overflow-hidden rounded-2xl border border-line">
                <PointsMap points={[{ id: product.id, ...point, title: localized(product.title, locale), subtitle: product.pickup_address }]} center={point} zoom={15} fit={false} />
              </div>
            ) : null}
          </section>
        </div>

        <aside className="space-y-5 lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-3xl border border-line bg-surface p-6 shadow-card">
            <div className="flex flex-wrap items-center gap-2">
              <ExpiryBadge date={product.expiry_date} t={t} />
              <StorageBadge storage={product.storage} min={product.temp_min} max={product.temp_max} t={t} />
              {!isAvailable ? <StatusBadge kind="product" status={product.status} t={t} /> : null}
            </div>
            <h1 className="mt-4 text-2xl font-extrabold leading-tight text-fg sm:text-3xl">{localized(product.title, locale)}</h1>
            {category ? (
              <p className="mt-2 inline-flex items-center gap-1.5 text-sm text-muted">
                <CategoryIcon name={category.icon} className="size-4 text-brand-500" />
                {locale === "uz" ? category.name_uz : category.name_ru}
              </p>
            ) : null}

            <dl className="mt-6 grid gap-3 border-t border-line pt-5 text-sm">
              {info.map((row) => (
                <div key={row.label} className="flex justify-between gap-4">
                  <dt className="text-muted">{row.label}</dt>
                  <dd className="text-right text-fg">{row.value}</dd>
                </div>
              ))}
              <div className="flex justify-between gap-4">
                <dt className="text-muted">{t.card.expires}</dt>
                <dd className="text-right text-fg">{formatDate(product.expiry_date, locale)}</dd>
              </div>
            </dl>
            {product.reviewed_at ? (
              <p className="mt-4 flex items-center gap-2 rounded-xl bg-violet-50 px-3 py-2 text-xs font-medium text-violet-700 dark:bg-violet-400/10 dark:text-violet-300">
                <ShieldCheck className="size-4" aria-hidden />
                {t.card.moderated} · {formatDateTime(product.reviewed_at, locale)}
              </p>
            ) : null}
          </div>

          <div className="rounded-3xl border border-line bg-surface p-6 shadow-card">
            <h2 className="mb-4 flex items-center gap-2 text-lg font-bold text-fg">
              <CalendarClock className="size-5 text-brand-500" aria-hidden />
              {t.booking.title}
            </h2>
            <BookingPanel />
          </div>

          {org ? (
            <div className="rounded-3xl border border-line bg-surface p-6 shadow-soft">
              <p className="text-xs font-semibold uppercase tracking-wide text-subtle">{t.product.donor}</p>
              <p className="mt-2 flex items-center gap-2 text-base font-bold text-fg">
                <Building2 className="size-5 text-brand-500" aria-hidden />
                {localized(org.name, locale)}
              </p>
              <p className="mt-1 text-sm text-muted">
                {t.orgTypes[org.org_type]} · {cityName(org.city, locale)}
              </p>
              {org.working_hours ? (
                <p className="mt-2 flex items-center gap-2 text-sm text-muted">
                  <Clock className="size-4" aria-hidden /> {org.working_hours}
                </p>
              ) : null}
              {org.status === "verified" ? (
                <p className="mt-3 flex items-center gap-2 text-sm font-medium text-brand-700 dark:text-brand-300">
                  <BadgeCheck className="size-4" aria-hidden />
                  {t.product.donorVerified}
                </p>
              ) : null}
              {donorContacts ? (
                <div className="mt-4 space-y-1 rounded-xl bg-accent-soft p-3 text-sm">
                  <p className="font-semibold text-fg">{donorContacts.contact_name}</p>
                  <a href={`tel:${donorContacts.contact_phone.replace(/[^+\d]/g, "")}`} className="flex items-center gap-2 text-accent-text hover:underline">
                    <Phone className="size-4" aria-hidden /> {donorContacts.contact_phone}
                  </a>
                </div>
              ) : user?.profile.role === "recipient" ? (
                <p className="mt-4 flex items-center gap-2 text-xs text-subtle">
                  <Lock className="size-3.5" aria-hidden /> {t.recipient.contactsHidden}
                </p>
              ) : null}
            </div>
          ) : null}

          {user && !isOwner && !isTestProduct ? <ComplaintForm productId={product.id} /> : null}
        </aside>
      </div>
    </div>
  );

  function BookingPanel() {
    if (isTestProduct) {
      return (
        <Alert tone="info">
          Тестовый режим: бронирование отключено. Товар существует только в локальном наборе и не связан с Supabase.
        </Alert>
      );
    }
    if (isOwner) {
      return (
        <div className="space-y-3">
          <Alert tone="info">{t.product.yourProduct}</Alert>
          <Link href="/dashboard/store/products" className={buttonClass("secondary", "md", "w-full")}>
            {t.product.manage}
          </Link>
        </div>
      );
    }
    if (myReservation && ACTIVE.includes(myReservation.status)) {
      return (
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-3 rounded-xl bg-surface-2 p-3 text-sm">
            <span className="font-medium text-fg">
              {formatNumber(myReservation.quantity, locale, 2)} {unit}
            </span>
            <StatusBadge kind="reservation" status={myReservation.status} t={t} />
          </div>
          <Link href="/dashboard/recipient/reservations" className={buttonClass("primary", "md", "w-full")}>
            {t.booking.goToReservations}
          </Link>
        </div>
      );
    }
    if (!isAvailable || new Date(product!.pickup_until) <= now) {
      return (
        <Alert tone="warning" title={t.product.notAvailable}>
          <Link href="/catalog" className="font-semibold underline">
            {t.nav.catalog}
          </Link>
        </Alert>
      );
    }
    if (!user) {
      return (
        <div className="space-y-3">
          <p className="text-sm text-muted">{t.booking.guest}</p>
          <Link href={`/login?next=/catalog/${product!.id}`} className={buttonClass("primary", "md", "w-full")}>
            {t.booking.guestCta}
          </Link>
        </div>
      );
    }
    if (user.profile.role !== "recipient") {
      return <Alert tone="info">{fmt(t.booking.notRecipient, { role: t.roles[user.profile.role] })}</Alert>;
    }
    if (!user.org) {
      return (
        <Alert tone="warning" action={<Link href="/dashboard/recipient/profile" className="font-semibold underline">{t.dashboard.fillOrg}</Link>}>
          {t.booking.orgMissing}
        </Alert>
      );
    }
    if (user.org.status !== "verified") {
      return <Alert tone="warning">{t.booking.orgPending}</Alert>;
    }
    return (
      <div className="space-y-4">
        <p className="flex items-center gap-2 text-xs font-medium text-muted">
          <Package className="size-4" aria-hidden />
          {fmt(t.booking.limitInfo, { active: activeCount, limit: user.org.reservation_limit })}
        </p>
        {activeCount >= user.org.reservation_limit ? (
          <Alert tone="warning" title={t.errors.RESERVATION_LIMIT} />
        ) : (
          <BookingForm
            productId={product!.id}
            unit={product!.unit}
            max={Number(product!.quantity_available)}
            minPickup={minPickup}
            maxPickup={maxPickup}
            windowLabel={{ from: formatDateTime(product!.pickup_from, locale), to: formatDateTime(product!.pickup_until, locale) }}
            cold={product!.storage !== "ambient"}
            discrete={["pcs", "box", "pack"].includes(product!.unit)}
          />
        )}
        {product!.storage !== "ambient" ? (
          <p className="flex items-center gap-2 text-xs text-sky-700 dark:text-sky-300">
            <Thermometer className="size-4" aria-hidden />
            {t.product.coldWarning}
          </p>
        ) : null}
        {product!.expiry_date === new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Tashkent" }).format(now) ? (
          <p className="flex items-center gap-2 text-xs font-medium text-amber-700 dark:text-amber-300">
            <AlertTriangle className="size-4" aria-hidden />
            {t.expiry.today}
          </p>
        ) : null}
      </div>
    );
  }
}
