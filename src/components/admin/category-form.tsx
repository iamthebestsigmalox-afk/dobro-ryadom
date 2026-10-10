"use client";

import { Trash2 } from "lucide-react";
import { adminDeleteCategory, adminSaveCategory } from "@/actions/admin";
import { STORAGE_TYPES } from "@/lib/constants";
import { useI18n } from "@/lib/i18n/client";
import { type Category } from "@/lib/types";
import { Checkbox, Field, Input, Select } from "@/components/ui/field";
import { FormMessage } from "@/components/ui/form-message";
import { SubmitButton } from "@/components/ui/submit-button";
import { CATEGORY_ICON_NAMES, CategoryIcon } from "@/components/ui/category-icon";
import { ActionForm } from "@/components/dashboard/action-form";
import { Pending, useActionForm } from "@/components/ui/action-form";

export function CategoryForm({ category }: { category?: Category }) {
  const { t } = useI18n();
  const { state, action, onSubmit, pending } = useActionForm(adminSaveCategory);
  const fe = state.fieldErrors ?? {};
  const a = t.admin;
  return (
    <div className="space-y-3">
      <form action={action} onSubmit={onSubmit} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4" noValidate>
      <Pending value={pending}>
        {category ? <input type="hidden" name="id" value={category.id} /> : null}
        <Field label={a.slug} htmlFor={`slug-${category?.id ?? "new"}`} required error={fe.slug}>
          <Input id={`slug-${category?.id ?? "new"}`} name="slug" defaultValue={category?.slug} pattern="[a-z0-9-]{2,40}" required />
        </Field>
        <Field label={a.nameRu} htmlFor={`ru-${category?.id ?? "new"}`} required error={fe.name_ru}>
          <Input id={`ru-${category?.id ?? "new"}`} name="name_ru" defaultValue={category?.name_ru} maxLength={80} required />
        </Field>
        <Field label={a.nameUz} htmlFor={`uz-${category?.id ?? "new"}`} required error={fe.name_uz}>
          <Input id={`uz-${category?.id ?? "new"}`} name="name_uz" defaultValue={category?.name_uz} maxLength={80} required />
        </Field>
        <Field label={a.icon} htmlFor={`icon-${category?.id ?? "new"}`} required>
          <Select id={`icon-${category?.id ?? "new"}`} name="icon" defaultValue={category?.icon ?? "package"}>
            {CATEGORY_ICON_NAMES.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label={a.imageUrl} htmlFor={`img-${category?.id ?? "new"}`} error={fe.image_url} className="sm:col-span-2">
          <Input id={`img-${category?.id ?? "new"}`} name="image_url" type="url" defaultValue={category?.image_url ?? ""} placeholder="https://" />
        </Field>
        <Field label={a.defaultStorage} htmlFor={`st-${category?.id ?? "new"}`}>
          <Select id={`st-${category?.id ?? "new"}`} name="default_storage" defaultValue={category?.default_storage ?? "ambient"}>
            {STORAGE_TYPES.map((s) => (
              <option key={s} value={s}>
                {t.storage[s]}
              </option>
            ))}
          </Select>
        </Field>
        <Field label={a.sortOrder} htmlFor={`so-${category?.id ?? "new"}`}>
          <Input id={`so-${category?.id ?? "new"}`} name="sort_order" type="number" min={0} defaultValue={category?.sort_order ?? 100} />
        </Field>
        <div className="flex flex-wrap gap-x-6 gap-y-2 sm:col-span-2 lg:col-span-4">
          <Checkbox name="is_perishable" defaultChecked={category?.is_perishable} label={a.perishable} />
          <Checkbox name="requires_review" defaultChecked={category?.requires_review} label={a.requiresReview} />
          <Checkbox name="is_active" defaultChecked={category ? category.is_active : true} label={a.active} />
        </div>
        <div className="sm:col-span-2 lg:col-span-4">
          <FormMessage state={state} />
          <SubmitButton size="sm" className="mt-2">
            {t.common.save}
          </SubmitButton>
        </div>
      </Pending>
    </form>
      {category ? (
        <ActionForm action={adminDeleteCategory}>
          <input type="hidden" name="id" value={category.id} />
          <SubmitButton size="sm" variant="ghost" className="text-red-600 dark:text-red-400">
            <Trash2 className="size-4" aria-hidden /> {t.common.delete}
          </SubmitButton>
        </ActionForm>
      ) : null}
    </div>
  );
}

export function CategoryPreview({ category }: { category: Category }) {
  const { t, locale } = useI18n();
  return (
    <span className="flex items-center gap-3">
      <span className="grid size-9 place-items-center rounded-xl bg-accent-soft text-accent-text">
        <CategoryIcon name={category.icon} className="size-4.5" />
      </span>
      <span>
        <span className="block font-semibold text-fg">{locale === "uz" ? category.name_uz : category.name_ru}</span>
        <span className="block text-xs text-subtle">
          {category.slug} · {t.storage[category.default_storage]}
          {category.is_perishable ? ` · ${t.admin.perishable}` : ""}
          {category.requires_review ? ` · ${t.admin.requiresReview}` : ""}
          {!category.is_active ? ` · ${t.admin.inactive}` : ""}
        </span>
      </span>
    </span>
  );
}
