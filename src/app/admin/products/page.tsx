import Link from "next/link";
import { PackagePlus, ShieldCheck } from "lucide-react";
import { adminModerateProduct } from "@/actions/admin";
import { cityName } from "@/lib/constants";
import { formatDate, formatDateTime, formatQuantity, formatWindow, temperatureLabel } from "@/lib/format";
import { getI18n } from "@/lib/i18n/server";
import { localized } from "@/lib/content-i18n";
import { createClient } from "@/lib/supabase/server";
import { Badge } from "@/components/ui/badge";
import { Alert } from "@/components/ui/alert";
import { buttonClass } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { StatusBadge } from "@/components/ui/status-badge";
import { ExpiryBadge } from "@/components/catalog/badges";
import { ProductImage } from "@/components/catalog/product-image";
import { AdminButton, AdminReasonForm } from "@/components/admin/admin-forms";
import { FilterChips } from "@/components/admin/filter-chips";
import { PageHeader } from "@/components/dashboard/page-header";

const STATUSES = ["pending_review", "published", "reserved", "blocked", "draft", "completed", "expired", "removed", "all"] as const;

export default async function AdminProducts({ searchParams }: { searchParams: Promise<{ status?: string; q?: string; saved?: string }> }) {
  const sp = await searchParams;
  const status = (STATUSES as readonly string[]).includes(sp.status ?? "") ? sp.status! : "pending_review";
  const q = (sp.q ?? "").replace(/[%_,()*\\:"']/g, " ").trim().slice(0, 80);
  const saved = sp.saved;
  const { t, locale } = await getI18n();
  const supabase = await createClient();

  let query = supabase
    .from("products")
    .select("*, category:categories(name_ru, name_uz, requires_review), organization:organizations(name, status)")
    .order("created_at", { ascending: false })
    .limit(60);
  if (status !== "all") query = query.eq("status", status as never);
  if (q) query = query.ilike("title", `%${q}%`);
  const { data: products } = await query;

  return (
    <>
      <PageHeader
        title={t.admin.products}
        action={
          <Link href="/admin/products/new" className={buttonClass("primary", "md")}>
            <PackagePlus className="size-4" aria-hidden /> {t.admin.newProduct}
          </Link>
        }
      />
      {saved === "published" ? <Alert tone="success">{t.productForm.published}</Alert> : null}
      {saved === "draft" ? <Alert tone="success">{t.productForm.savedDraft}</Alert> : null}
      <form className="flex gap-2" action="/admin/products">
        <input type="hidden" name="status" value={status} />
        <input
          name="q"
          defaultValue={q}
          placeholder={t.catalog.searchPlaceholder}
          className="h-10 flex-1 rounded-xl border border-line-strong bg-surface px-3.5 text-sm text-fg outline-none focus:border-brand-500"
        />
        <button type="submit" className="h-10 rounded-xl bg-navy-900 px-4 text-sm font-semibold text-white dark:bg-brand-500 dark:text-navy-950">
          {t.common.find}
        </button>
      </form>
      <FilterChips
        active={status}
        items={STATUSES.map((s) => ({ key: s, label: s === "all" ? t.common.all : t.productStatus[s], href: `/admin/products?status=${s}` }))}
      />
      {!products?.length ? (
        <EmptyState icon={<ShieldCheck className="size-6" />} title={t.admin.emptyQueue} />
      ) : (
        <ul className="space-y-4">
          {products.map((p) => {
            const temp = temperatureLabel(p.storage, p.temp_min, p.temp_max);
            return (
              <li key={p.id} className="rounded-2xl border border-line bg-surface p-5 shadow-soft">
                <div className="flex flex-col gap-4 sm:flex-row">
                  <div className="relative aspect-[4/3] w-full shrink-0 overflow-hidden rounded-xl bg-surface-2 sm:w-40">
                    <ProductImage path={p.photos[0]} alt="" sizes="160px" width={400} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <Link href={`/catalog/${p.id}`} className="text-lg font-bold text-fg hover:text-accent-text">
                          {localized(p.title, locale)}
                        </Link>
                        <p className="text-sm text-muted">
                          {localized(p.organization?.name, locale)} · {locale === "uz" ? p.category?.name_uz : p.category?.name_ru} · {cityName(p.city, locale)}
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        <StatusBadge kind="product" status={p.status} t={t} />
                      </div>
                    </div>
                    <dl className="mt-3 grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <dt className="text-subtle">{t.product.expiryDate}:</dt>
                        <dd className="text-fg">
                          {t.expiryKind[p.expiry_kind]} {formatDate(p.expiry_date, locale)}
                        </dd>
                        <ExpiryBadge date={p.expiry_date} t={t} />
                      </div>
                      <div className="flex gap-2">
                        <dt className="text-subtle">{t.common.quantity}:</dt>
                        <dd className="text-fg">{formatQuantity(p.quantity, p.unit, locale, t)}</dd>
                      </div>
                      <div className="flex gap-2">
                        <dt className="text-subtle">{t.product.storage}:</dt>
                        <dd className="text-fg">
                          {t.storage[p.storage]}
                          {temp ? ` · ${temp}` : ""}
                        </dd>
                      </div>
                      <div className="flex gap-2">
                        <dt className="text-subtle">{t.product.pickupWindow}:</dt>
                        <dd className="text-fg">{formatWindow(p.pickup_from, p.pickup_until, locale)}</dd>
                      </div>
                      <div className="flex gap-2 sm:col-span-2">
                        <dt className="text-subtle">{t.productForm.safetySection}:</dt>
                        <dd className="text-fg">
                          {[p.packaging_intact && t.product.packaging, p.labeling_present && t.product.labeling, p.storage_confirmed && t.product.storageConfirmed]
                            .filter(Boolean)
                            .join(" · ") || "—"}
                        </dd>
                      </div>
                    </dl>
                    {p.review_flags.length ? (
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        <span className="text-xs font-semibold text-subtle">{t.admin.flags}:</span>
                        {p.review_flags.map((f) => (
                          <Badge key={f} tone="amber">
                            {t.reviewFlags[f as keyof typeof t.reviewFlags] ?? f}
                          </Badge>
                        ))}
                      </div>
                    ) : null}
                    {p.description ? <p className="mt-3 line-clamp-3 text-sm text-muted">{localized(p.description, locale)}</p> : null}
                    {p.moderation_note ? (
                      <p className="mt-2 text-xs text-subtle">
                        {t.product.reviewNote}: {p.moderation_note} {p.reviewed_at ? `(${formatDateTime(p.reviewed_at, locale)})` : ""}
                      </p>
                    ) : null}
                    <div className="mt-4 flex flex-wrap items-start gap-2 border-t border-line pt-4">
                      {p.status === "pending_review" ? (
                        <>
                          <AdminButton action={adminModerateProduct} fields={{ id: p.id, action: "approve" }} variant="primary">
                            {t.admin.approve}
                          </AdminButton>
                          <AdminReasonForm action={adminModerateProduct} fields={{ id: p.id, action: "reject" }} label={t.admin.returnToDraft} />
                        </>
                      ) : null}
                      {p.status !== "blocked" && p.status !== "completed" ? (
                        <AdminReasonForm action={adminModerateProduct} fields={{ id: p.id, action: "block" }} label={t.admin.blockNow} variant="danger" />
                      ) : null}
                      {p.status === "blocked" ? (
                        <AdminReasonForm action={adminModerateProduct} fields={{ id: p.id, action: "unblock" }} label={t.admin.unblock} required={false} />
                      ) : null}
                    </div>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
