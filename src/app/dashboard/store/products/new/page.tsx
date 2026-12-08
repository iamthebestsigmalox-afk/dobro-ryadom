import { requireRole } from "@/lib/auth";
import { getCategories } from "@/lib/data/catalog";
import { getI18n } from "@/lib/i18n/server";
import { OrgStatusBanner } from "@/components/dashboard/org-status-banner";
import { PageHeader } from "@/components/dashboard/page-header";
import { ProductForm } from "@/components/forms/product-form";
import { productFormDefaults } from "@/lib/product-defaults";

export default async function NewProductPage() {
  const user = await requireRole(["donor", "recipient"]);
  const { t } = await getI18n();
  const categories = await getCategories();
  const org = user.org;
  return (
    <>
      <PageHeader title={t.productForm.createTitle} />
      {org?.status !== "verified" ? <OrgStatusBanner org={org} t={t} profileHref="/dashboard/store/profile" /> : null}
      {org ? (
        <ProductForm categories={categories} defaults={productFormDefaults(org)} />
      ) : null}
    </>
  );
}
