import Link from "next/link";
import { Eye, PackagePlus, Pencil, Trash2 } from "lucide-react";
import { deleteDraft } from "@/actions/products";
import { requireRole } from "@/lib/auth";
import { formatDate, formatNumber } from "@/lib/format";
import { getI18n } from "@/lib/i18n/server";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/cn";
import { Alert } from "@/components/ui/alert";
import { buttonClass } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { StatusBadge } from "@/components/ui/status-badge";
import { ExpiryBadge } from "@/components/catalog/badges";
import { ProductImage } from "@/components/catalog/product-image";
import { OrgStatusBanner } from "@/components/dashboard/org-status-banner";
import { PageHeader } from "@/components/dashboard/page-header";
import { WithdrawForm } from "@/components/dashboard/withdraw-form";

const FILTERS = ["all", "published", "pending_review", "draft", "reserved", "completed", "expired", "removed", "blocked"] as const;

export default async function StoreProducts({ searchParams }: { searchParams: Promise<{ status?: string; saved?: string }> }) {
  const { status = "all", saved } = await searchParams;
  const user = await requireRole(["donor"]);
  const { t, locale } = await getI18n();
  const supabase = await createClient();

  let products: Array<{
    id: string;
    title: string;
    status: string;
    expiry_date: string;
    quantity: number;
    quantity_available: number;
    unit: string;
    photos: string[];
    review_flags: string[];
    moderation_note: string | null;
    published_at: string | null;
    is_demo: boolean;
  }> = [];
  if (user.org) {
    let query = supabase
      .from("products")
      .select("id, title, status, expiry_date, quantity, quantity_available, unit, photos, review_flags, moderation_note, published_at, is_demo")
      .eq("organization_id", user.org.id)
      .order("created_at", { ascending: false });
    if (status !== "all" && (FILTERS as readonly string[]).includes(status)) query = query.eq("status", status as never);
    products = (await query).data ?? [];
  }

  const savedMessage = saved === "published" ? t.productForm.published : saved === "review" ? t.productForm.sentToReview : saved === "draft" ? t.productForm.savedDraft : null;

  return (
    <>
      <PageHeader
        title={t.store.productsTitle}
        action={
          user.org?.status === "verified" || user.org?.status === "pending" ? (
            <Link href="/dashboard/store/products/new" className={buttonClass("primary", "md")}>
              <PackagePlus className="size-4" aria-hidden /> {t.dashboard.newProduct}
            </Link>
          ) : null
        }
      />
      <OrgStatusBanner org={user.org} t={t} profileHref="/dashboard/store/profile" />
      {savedMessage ? <Alert tone={saved === "review" ? "info" : "success"}>{savedMessage}</Alert> : null}

      <div className="-mx-4 flex gap-1.5 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
        {FILTERS.map((f) => (
          <Link
            key={f}
            href={f === "all" ? "/dashboard/store/products" : `/dashboard/store/products?status=${f}`}
            className={cn(
              "shrink-0 rounded-full px-3.5 py-1.5 text-sm font-medium transition",
              status === f ? "bg-navy-900 text-white dark:bg-brand-500 dark:text-navy-950" : "bg-surface-2 text-muted hover:text-fg",
            )}
          >
            {f === "all" ? t.store.filterAll : t.productStatus[f]}
          </Link>
        ))}
      </div>

      {products.length === 0 ? (
        <EmptyState
          icon={<PackagePlus className="size-6" />}
          title={t.store.productsEmpty}
          action={
            user.org ? (
              <Link href="/dashboard/store/products/new" className={buttonClass("primary", "md")}>
                {t.store.createFirst}
              </Link>
            ) : null
          }
        />
      ) : (
        <ul className="space-y-3">
          {products.map((p) => (
            <li key={p.id} className="rounded-2xl border border-line bg-surface p-4 shadow-soft">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                <div className="flex min-w-0 flex-1 items-center gap-4">
                  <div className="relative size-16 shrink-0 overflow-hidden rounded-xl bg-surface-2">
                    <ProductImage path={p.photos[0]} alt="" sizes="64px" width={160} />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-fg">{p.title}</p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                      <StatusBadge kind="product" status={p.status} t={t} />
                      {["published", "pending_review", "reserved"].includes(p.status) ? <ExpiryBadge date={p.expiry_date} t={t} /> : null}
                      {p.is_demo ? <span className="text-xs font-semibold text-subtle">{t.common.demo}</span> : null}
                    </div>
                    <p className="mt-1.5 text-xs text-muted">
                      {t.store.colExpiry}: {formatDate(p.expiry_date, locale)} · {t.store.colQuantity}: {formatNumber(p.quantity_available, locale, 2)} / {formatNumber(p.quantity, locale, 2)}{" "}
                      {t.units[p.unit as keyof typeof t.units]}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-start gap-1">
                  {["published", "reserved", "completed"].includes(p.status) ? (
                    <Link href={`/catalog/${p.id}`} className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-semibold text-muted hover:bg-surface-2 hover:text-fg">
                      <Eye className="size-4" aria-hidden /> {t.store.view}
                    </Link>
                  ) : null}
                  {["draft", "published", "pending_review", "removed"].includes(p.status) ? (
                    <Link href={`/dashboard/store/products/${p.id}/edit`} className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-semibold text-muted hover:bg-surface-2 hover:text-fg">
                      <Pencil className="size-4" aria-hidden /> {t.common.edit}
                    </Link>
                  ) : null}
                  {["published", "pending_review", "reserved", "draft"].includes(p.status) && p.published_at ? <WithdrawForm id={p.id} /> : null}
                  {p.status === "draft" && !p.published_at ? (
                    <form action={deleteDraft}>
                      <input type="hidden" name="id" value={p.id} />
                      <button type="submit" className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-semibold text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-500/10">
                        <Trash2 className="size-4" aria-hidden /> {t.common.delete}
                      </button>
                    </form>
                  ) : null}
                </div>
              </div>
              {p.status === "pending_review" && p.review_flags.length ? (
                <p className="mt-3 rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-900 dark:bg-amber-400/10 dark:text-amber-200">
                  {p.review_flags.map((f) => t.reviewFlags[f as keyof typeof t.reviewFlags] ?? f).join(" · ")}
                </p>
              ) : null}
              {p.moderation_note ? (
                <p className="mt-3 rounded-xl bg-surface-2 px-3 py-2 text-xs text-muted">
                  <span className="font-semibold text-fg">{t.product.reviewNote}:</span> {p.moderation_note}
                </p>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
