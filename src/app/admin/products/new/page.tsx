import Link from "next/link";
import { PackagePlus } from "lucide-react";
import { adminSaveProduct } from "@/actions/admin-products";
import { requireRole } from "@/lib/auth";
import { getCategories } from "@/lib/data/catalog";
import { getI18n } from "@/lib/i18n/server";
import { productFormDefaults } from "@/lib/product-defaults";
import { createClient } from "@/lib/supabase/server";
import { buttonClass } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/dashboard/page-header";
import { ProductForm } from "@/components/forms/product-form";

// Администратор создаёт продукт от имени проверенной организации
// типа donor или recipient. Организация выбирается через ?org=<uuid>.
export default async function AdminNewProduct({ searchParams }: { searchParams: Promise<{ org?: string }> }) {
  await requireRole(["admin"], "/admin/products/new");
  const sp = await searchParams;
  const { t } = await getI18n();
  const supabase = await createClient();

  const { data: organizations } = await supabase
    .from("organizations")
    .select("*")
    .eq("status", "verified")
    .in("kind", ["donor", "recipient"])
    .order("name");

  const list = organizations ?? [];
  const selected = list.find((o) => o.id === sp.org) ?? null;
  const categories = await getCategories();

  return (
    <>
      <PageHeader
        title={t.admin.newProduct}
        subtitle={t.admin.chooseOrgHint}
        action={
          <Link href="/admin/products" className={buttonClass("secondary", "md")}>
            {t.common.back}
          </Link>
        }
      />

      {list.length === 0 ? (
        <EmptyState
          icon={<PackagePlus className="size-6" />}
          title={t.admin.noVerifiedOrgs}
          action={
            <Link href="/admin/organizations" className={buttonClass("secondary", "md")}>
              {t.admin.organizations}
            </Link>
          }
        />
      ) : (
        <>
          <form method="get" className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-4 shadow-soft sm:flex-row sm:items-end">
            <label className="flex-1 text-sm font-medium text-fg">
              <span className="mb-1.5 block">{t.admin.chooseOrg}</span>
              <select
                name="org"
                defaultValue={selected?.id ?? ""}
                required
                className="h-10 w-full rounded-xl border border-line-strong bg-surface px-3.5 text-sm text-fg outline-none focus:border-brand-500"
              >
                <option value="" disabled>
                  {t.admin.chooseOrg}
                </option>
                {list.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.name} — {t.roles[o.kind]} · {t.orgTypes[o.org_type]}
                  </option>
                ))}
              </select>
            </label>
            <button type="submit" className={buttonClass("primary", "md")}>
              {t.common.apply}
            </button>
          </form>

          {selected ? (
            <div className="mt-6">
              <ProductForm
                categories={categories}
                defaults={productFormDefaults(selected)}
                action={adminSaveProduct}
                organizationId={selected.id}
              />
            </div>
          ) : (
            <div className="mt-6">
              <EmptyState icon={<PackagePlus className="size-6" />} title={t.admin.selectOrg} />
            </div>
          )}
        </>
      )}
    </>
  );
}
