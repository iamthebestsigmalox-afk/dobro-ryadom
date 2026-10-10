import { getI18n } from "@/lib/i18n/server";
import { createClient } from "@/lib/supabase/server";
import { CategoryForm, CategoryPreview } from "@/components/admin/category-form";
import { PageHeader } from "@/components/dashboard/page-header";

export default async function AdminCategories() {
  const { t } = await getI18n();
  const supabase = await createClient();
  const { data: categories } = await supabase.from("categories").select("*").order("sort_order");

  return (
    <>
      <PageHeader title={t.admin.categories} />
      <details className="rounded-2xl border border-brand-200 bg-surface p-5 shadow-soft dark:border-brand-500/25">
        <summary className="cursor-pointer font-bold text-accent-text">+ {t.admin.newCategory}</summary>
        <div className="mt-5">
          <CategoryForm />
        </div>
      </details>
      <ul className="space-y-2">
        {(categories ?? []).map((c) => (
          <li key={c.id}>
            <details className="rounded-2xl border border-line bg-surface p-4 shadow-soft">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3">
                <CategoryPreview category={c} />
                <span className="text-sm font-semibold text-accent-text">{t.common.edit}</span>
              </summary>
              <div className="mt-5 border-t border-line pt-5">
                <CategoryForm category={c} />
              </div>
            </details>
          </li>
        ))}
      </ul>
    </>
  );
}
