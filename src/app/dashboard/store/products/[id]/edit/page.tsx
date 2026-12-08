import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { getCategories } from "@/lib/data/catalog";
import { getI18n } from "@/lib/i18n/server";
import { createClient } from "@/lib/supabase/server";
import { Alert } from "@/components/ui/alert";
import { PageHeader } from "@/components/dashboard/page-header";
import { ProductForm } from "@/components/forms/product-form";
import { productFormDefaults } from "@/lib/product-defaults";

export default async function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireRole(["donor", "recipient"]);
  const { t } = await getI18n();
  if (!user.org || !/^[0-9a-f-]{36}$/i.test(id)) notFound();

  const supabase = await createClient();
  const [{ data: product }, categories, { count }] = await Promise.all([
    supabase.from("products").select("*").eq("id", id).eq("organization_id", user.org.id).maybeSingle(),
    getCategories(),
    supabase.from("reservations").select("id", { count: "exact", head: true }).eq("product_id", id).in("status", ["pending", "confirmed", "in_transit", "delivered"]),
  ]);
  if (!product) notFound();

  const locked = (count ?? 0) > 0 || ["blocked", "completed", "expired", "reserved"].includes(product.status);

  return (
    <>
      <PageHeader title={t.productForm.editTitle} subtitle={product.title} />
      {locked ? (
        <Alert tone="warning">{(count ?? 0) > 0 ? t.store.editLocked : t.errors.PRODUCT_LOCKED}</Alert>
      ) : (
        <ProductForm
          categories={categories}
          product={product}
          defaults={productFormDefaults(user.org)}
        />
      )}
    </>
  );
}
