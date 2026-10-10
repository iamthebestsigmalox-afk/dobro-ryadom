import Link from "next/link";
import { AlertTriangle, CalendarClock, Mail, MessageSquare, Phone, Snowflake, Truck, User } from "lucide-react";
import type { Locale } from "@/lib/constants";
import type { OrgReservation } from "@/lib/data/dashboard";
import { formatDateTime, formatQuantity } from "@/lib/format";
import type { Dictionary } from "@/lib/i18n";
import { Badge } from "@/components/ui/badge";
import { StatusBadge } from "@/components/ui/status-badge";
import { ProductImage } from "@/components/catalog/product-image";

type Contact = { contact_name: string; contact_phone: string; contact_email: string | null } | undefined;

export function ReservationCard({
  r,
  side,
  t,
  locale,
  contact,
  volunteer,
  actions,
}: {
  r: OrgReservation;
  side: "donor" | "recipient";
  t: Dictionary;
  locale: Locale;
  contact?: Contact;
  volunteer?: { full_name: string; phone: string | null } | null;
  actions?: React.ReactNode;
}) {
  const p = r.product;
  const other = side === "donor" ? r.recipient : r.donor;
  const delivery = Array.isArray(r.delivery) ? r.delivery[0] : r.delivery;
  const blocked = p?.status === "blocked";

  return (
    <article className="rounded-2xl border border-line bg-surface p-4 shadow-soft sm:p-5">
      <div className="flex gap-4">
        <div className="relative size-16 shrink-0 overflow-hidden rounded-xl bg-surface-2 sm:size-20">
          <ProductImage path={p?.photos?.[0]} alt="" sizes="80px" width={200} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              <Link href={`/catalog/${p?.id}`} className="font-bold text-fg hover:text-accent-text">
                {p?.title}
              </Link>
              <p className="mt-0.5 text-sm text-muted">
                {side === "donor" ? t.store.recipient : t.recipient.donor}: <span className="font-medium text-fg">{other?.name}</span>
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {r.is_demo ? <Badge tone="navy">{t.common.demo}</Badge> : null}
              <StatusBadge kind="reservation" status={r.status} t={t} />
            </div>
          </div>
          <dl className="mt-3 grid gap-x-6 gap-y-1.5 text-sm sm:grid-cols-2">
            <div className="flex gap-2">
              <dt className="text-subtle">{t.common.quantity}:</dt>
              <dd className="font-semibold text-fg">{p ? formatQuantity(r.quantity, p.unit, locale, t) : r.quantity}</dd>
            </div>
            <div className="flex items-center gap-2">
              <CalendarClock className="size-4 text-subtle" aria-hidden />
              <dd className="text-fg">{formatDateTime(r.pickup_at, locale)}</dd>
            </div>
            <div className="flex items-center gap-2">
              <Truck className="size-4 text-subtle" aria-hidden />
              <dd className="text-fg">
                {r.needs_delivery ? t.store.deliveryNeeded : t.store.selfPickup}
                {delivery ? ` · ${t.deliveryStatus[delivery.status as keyof Dictionary["deliveryStatus"]]}` : ""}
              </dd>
            </div>
            {r.boxes_count ? (
              <div className="flex gap-2">
                <dt className="text-subtle">{t.store.boxes}:</dt>
                <dd className="text-fg">{r.boxes_count}</dd>
              </div>
            ) : null}
            {r.cold_chain_confirmed ? (
              <div className="flex items-center gap-2 text-sky-700 dark:text-sky-300 sm:col-span-2">
                <Snowflake className="size-4" aria-hidden /> {t.store.coldChainOk}
              </div>
            ) : null}
          </dl>
          {r.comment ? (
            <p className="mt-3 flex gap-2 rounded-xl bg-surface-2 px-3 py-2 text-sm text-fg">
              <MessageSquare className="mt-0.5 size-4 shrink-0 text-subtle" aria-hidden />
              {r.comment}
            </p>
          ) : null}
          {r.donor_note && r.donor_note !== "withdrawn" && r.donor_note !== "blocked_by_moderator" ? (
            <p className="mt-2 text-sm text-muted">
              <span className="font-medium text-fg">{t.common.comment}:</span> {r.donor_note}
            </p>
          ) : null}
          {r.receipt_note ? (
            <p className="mt-2 text-sm italic text-muted">«{r.receipt_note}»</p>
          ) : null}
          {blocked ? (
            <p className="mt-3 flex items-center gap-2 rounded-xl bg-red-50 px-3 py-2 text-sm font-medium text-red-700 dark:bg-red-500/10 dark:text-red-300">
              <AlertTriangle className="size-4" aria-hidden /> {t.recipient.safetyAlert}
            </p>
          ) : null}

          {contact || volunteer ? (
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              {contact ? (
                <div className="rounded-xl border border-line p-3 text-sm">
                  <p className="text-xs font-semibold uppercase tracking-wide text-subtle">{t.common.contacts}</p>
                  <p className="mt-1 font-medium text-fg">{contact.contact_name}</p>
                  <a href={`tel:${contact.contact_phone.replace(/[^+\d]/g, "")}`} className="mt-0.5 flex items-center gap-1.5 text-accent-text hover:underline">
                    <Phone className="size-3.5" aria-hidden /> {contact.contact_phone}
                  </a>
                  {contact.contact_email ? (
                    <a href={`mailto:${contact.contact_email}`} className="mt-0.5 flex items-center gap-1.5 text-accent-text hover:underline">
                      <Mail className="size-3.5" aria-hidden /> {contact.contact_email}
                    </a>
                  ) : null}
                  <p className="mt-1 text-xs text-subtle">{other?.address}</p>
                </div>
              ) : null}
              {volunteer ? (
                <div className="rounded-xl border border-line p-3 text-sm">
                  <p className="text-xs font-semibold uppercase tracking-wide text-subtle">{t.store.volunteer}</p>
                  <p className="mt-1 flex items-center gap-1.5 font-medium text-fg">
                    <User className="size-3.5" aria-hidden /> {volunteer.full_name}
                  </p>
                  {volunteer.phone ? (
                    <a href={`tel:${volunteer.phone.replace(/[^+\d]/g, "")}`} className="mt-0.5 flex items-center gap-1.5 text-accent-text hover:underline">
                      <Phone className="size-3.5" aria-hidden /> {volunteer.phone}
                    </a>
                  ) : null}
                </div>
              ) : null}
            </div>
          ) : null}

          {actions ? <div className="mt-4 border-t border-line pt-4">{actions}</div> : null}
        </div>
      </div>
    </article>
  );
}
