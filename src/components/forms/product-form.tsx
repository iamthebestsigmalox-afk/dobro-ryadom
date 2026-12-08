"use client";

import { useState } from "react";
import { Info, Send, Save, ShieldCheck } from "lucide-react";
import { saveProduct } from "@/actions/products";
import { CITIES, STORAGE_TYPES, UNITS, cityCenter } from "@/lib/constants";
import { toDateTimeLocal } from "@/lib/format";
import { useI18n } from "@/lib/i18n/client";
import { type ActionState, type Category, type Product } from "@/lib/types";
import { Alert } from "@/components/ui/alert";
import { Checkbox, Field, Input, Select, Textarea } from "@/components/ui/field";
import { FormMessage } from "@/components/ui/form-message";
import { SubmitButton } from "@/components/ui/submit-button";
import { LocationPicker } from "@/components/map";
import { PhotoUploader } from "./photo-uploader";
import { Pending, useActionForm } from "@/components/ui/action-form";

// Значения по умолчанию считаются на сервере (одинаковы при SSR и гидрации)
export type ProductFormDefaults = {
  city: string;
  address: string;
  lat: number | null;
  lng: number | null;
  today: string;
  expiry: string;
  pickupFrom: string;
  pickupUntil: string;
};

export function ProductForm({
  categories,
  product,
  defaults,
  action = saveProduct,
  organizationId,
}: {
  categories: Category[];
  product?: Product;
  defaults: ProductFormDefaults;
  // Владелец организации использует saveProduct, администратор — adminSaveProduct.
  action?: (prev: ActionState, formData: FormData) => Promise<ActionState>;
  // Для администраторского создания: продукт сохраняется за выбранную организацию.
  organizationId?: string;
}) {
  const { t, locale } = useI18n();
  const { state, action: formAction, onSubmit, pending } = useActionForm(action);
  const fe = state.fieldErrors ?? {};
  const pf = t.productForm;

  const [categoryId, setCategoryId] = useState<number>(product?.category_id ?? categories[0]?.id ?? 0);
  const category = categories.find((c) => c.id === categoryId);
  const [storage, setStorage] = useState<string>(product?.storage ?? category?.default_storage ?? "ambient");
  const [expiry, setExpiry] = useState(product?.expiry_date ?? defaults.expiry);
  // Для нового объявления окно получения по умолчанию следует за сроком годности.
  // Если донор изменил его вручную, больше не перезаписываем.
  const [pickupUntil, setPickupUntil] = useState(product ? toDateTimeLocal(product.pickup_until) : defaults.pickupUntil);
  const [pickupUntilManual, setPickupUntilManual] = useState(Boolean(product));
  const [unit, setUnit] = useState<string>(product?.unit ?? "kg");
  const today = defaults.today;

  const section = "rounded-2xl border border-line bg-surface p-5 shadow-soft sm:p-6";
  const h2 = "mb-5 text-base font-bold text-fg";

  return (
    <form action={formAction} onSubmit={onSubmit} className="space-y-6" noValidate>
      <Pending value={pending}>
      {product ? <input type="hidden" name="id" value={product.id} /> : null}
      {organizationId ? <input type="hidden" name="organization_id" value={organizationId} /> : null}

      <section className={section}>
        <h2 className={h2}>{pf.basics}</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={pf.title} htmlFor="title" required error={fe.title} className="sm:col-span-2">
            <Input id="title" name="title" defaultValue={product?.title} placeholder={pf.titlePlaceholder} maxLength={120} required aria-invalid={!!fe.title} />
          </Field>
          <Field label={pf.category} htmlFor="category_id" required error={fe.category_id}>
            <Select
              id="category_id"
              name="category_id"
              value={categoryId}
              onChange={(e) => {
                const id = Number(e.target.value);
                setCategoryId(id);
                const next = categories.find((c) => c.id === id);
                if (next && next.default_storage !== "ambient" && storage === "ambient") setStorage(next.default_storage);
              }}
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {locale === "uz" ? c.name_uz : c.name_ru}
                </option>
              ))}
            </Select>
          </Field>
          <Field label={pf.allergens} htmlFor="allergens" optionalLabel={t.common.optional}>
            <Input id="allergens" name="allergens" defaultValue={product?.allergens ?? ""} placeholder={pf.allergensPlaceholder} maxLength={300} />
          </Field>
          <Field label={pf.description} htmlFor="description" optionalLabel={t.common.optional} className="sm:col-span-2">
            <Textarea id="description" name="description" defaultValue={product?.description ?? ""} placeholder={pf.descriptionPlaceholder} maxLength={2000} rows={4} />
          </Field>
        </div>
        {category?.requires_review ? (
          <Alert tone="info" className="mt-4">
            {t.reviewFlags.category_requires_review}
          </Alert>
        ) : null}
      </section>

      <section className={section}>
        <h2 className={h2}>{pf.amount}</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Field label={pf.quantity} htmlFor="quantity" required error={fe.quantity}>
            <Input id="quantity" name="quantity" type="number" inputMode="decimal" min={0} step={["pcs", "box", "pack"].includes(unit) ? 1 : 0.1} defaultValue={product?.quantity ?? ""} required aria-invalid={!!fe.quantity} />
          </Field>
          <Field label={pf.unit} htmlFor="unit" required>
            <Select id="unit" name="unit" value={unit} onChange={(e) => setUnit(e.target.value)}>
              {UNITS.map((u) => (
                <option key={u} value={u}>
                  {t.unitsLong[u]}
                </option>
              ))}
            </Select>
          </Field>
          {unit !== "kg" ? (
            <Field label={pf.weight} htmlFor="weight_kg" optionalLabel={t.common.optional} hint={pf.weightHint}>
              <Input id="weight_kg" name="weight_kg" type="number" inputMode="decimal" min={0} step={0.1} defaultValue={product?.weight_kg ?? ""} />
            </Field>
          ) : null}
          <Field label={pf.boxes} htmlFor="boxes_count" optionalLabel={t.common.optional}>
            <Input id="boxes_count" name="boxes_count" type="number" min={0} step={1} defaultValue={product?.boxes_count ?? ""} />
          </Field>
        </div>
      </section>

      <section className={section}>
        <h2 className={h2}>{pf.expirySection}</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label={pf.expiryDate} htmlFor="expiry_date" required error={fe.expiry_date}>
            <Input
              id="expiry_date"
              name="expiry_date"
              type="date"
              min={today}
              value={expiry}
              onChange={(e) => {
                const next = e.target.value;
                setExpiry(next);
                if (!pickupUntilManual && next) setPickupUntil(`${next}T23:59`);
              }}
              required
              aria-invalid={!!fe.expiry_date}
            />
          </Field>
          <Field label={pf.expiryKind} htmlFor="expiry_kind" required>
            <Select id="expiry_kind" name="expiry_kind" defaultValue={product?.expiry_kind ?? "use_by"}>
              <option value="use_by">{t.expiryKind.use_by}</option>
              <option value="best_before">{t.expiryKind.best_before}</option>
            </Select>
          </Field>
          <Field label={pf.productionDate} htmlFor="production_date" optionalLabel={t.common.optional}>
            <Input id="production_date" name="production_date" type="date" max={today} defaultValue={product?.production_date ?? ""} />
          </Field>
        </div>
        <div className="mt-4 space-y-3">
          {expiry && expiry < today ? <Alert tone="danger">{pf.expiredWarning}</Alert> : null}
          {category?.is_perishable ? <Alert tone="warning">{pf.perishableWarning}</Alert> : null}
        </div>
      </section>

      <section className={section}>
        <h2 className={h2}>{pf.storageSection}</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label={pf.storage} htmlFor="storage" required hint={t.storageHint[storage as "ambient"]}>
            <Select id="storage" name="storage" value={storage} onChange={(e) => setStorage(e.target.value)}>
              {STORAGE_TYPES.map((s) => (
                <option key={s} value={s} disabled={(category?.default_storage === "chilled" && s === "ambient") || (category?.default_storage === "frozen" && s !== "frozen")}>
                  {t.storage[s]}
                </option>
              ))}
            </Select>
          </Field>
          {storage !== "ambient" ? (
            <>
              {storage === "chilled" ? (
                <Field label={pf.tempMin} htmlFor="temp_min" required error={fe.temp_min}>
                  <Input id="temp_min" name="temp_min" type="number" step={0.5} min={-1} max={8} defaultValue={product?.temp_min ?? 2} required />
                </Field>
              ) : (
                <input type="hidden" name="temp_min" value="" />
              )}
              <Field label={pf.tempMax} htmlFor="temp_max" required error={fe.temp_max}>
                <Input
                  id="temp_max"
                  name="temp_max"
                  type="number"
                  step={0.5}
                  min={storage === "frozen" ? -40 : -1}
                  max={storage === "frozen" ? -18 : 8}
                  defaultValue={product?.temp_max ?? (storage === "frozen" ? -18 : 6)}
                  key={storage}
                  required
                />
              </Field>
            </>
          ) : null}
        </div>
        {category && category.default_storage !== "ambient" ? (
          <Alert tone="info" className="mt-4">
            {pf.coldWarning}
          </Alert>
        ) : null}
      </section>

      <section className={section}>
        <h2 className={h2}>{pf.pickupSection}</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={pf.city} htmlFor="city" required error={fe.city}>
            <Select id="city" name="city" defaultValue={product?.city ?? defaults.city}>
              {CITIES.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {c[locale]}
                </option>
              ))}
            </Select>
          </Field>
          <Field label={pf.pickupAddress} htmlFor="pickup_address" required error={fe.pickup_address}>
            <Input id="pickup_address" name="pickup_address" defaultValue={product?.pickup_address ?? defaults.address} maxLength={300} required aria-invalid={!!fe.pickup_address} />
          </Field>
          <Field label={pf.pickupFrom} htmlFor="pickup_from" required error={fe.pickup_from}>
            <Input id="pickup_from" name="pickup_from" type="datetime-local" defaultValue={product ? toDateTimeLocal(product.pickup_from) : defaults.pickupFrom} required />
          </Field>
          <Field label={pf.pickupUntil} htmlFor="pickup_until" required error={fe.pickup_until} hint={pf.pickupHint}>
            <Input
              id="pickup_until"
              name="pickup_until"
              type="datetime-local"
              value={pickupUntil}
              onChange={(e) => {
                setPickupUntil(e.target.value);
                setPickupUntilManual(true);
              }}
              required
            />
          </Field>
          <Field label={pf.pickupNotes} htmlFor="pickup_notes" optionalLabel={t.common.optional} className="sm:col-span-2">
            <Input id="pickup_notes" name="pickup_notes" defaultValue={product?.pickup_notes ?? ""} placeholder={pf.pickupNotesPlaceholder} maxLength={500} />
          </Field>
          <div className="sm:col-span-2">
            <p className="mb-1.5 text-sm font-medium text-fg">{pf.location}</p>
            <LocationPicker
              defaultValue={
                product?.lat && product?.lng
                  ? { lat: product.lat, lng: product.lng }
                  : defaults.lat && defaults.lng
                    ? { lat: defaults.lat, lng: defaults.lng }
                    : null
              }
              center={cityCenter(product?.city ?? defaults.city)}
            />
          </div>
        </div>
      </section>

      <section className={section}>
        <h2 className={h2}>{pf.photos}</h2>
        <PhotoUploader existing={product?.photos ?? []} />
      </section>

      <section className={`${section} border-brand-200 dark:border-brand-500/25`}>
        <h2 className={`${h2} flex items-center gap-2`}>
          <ShieldCheck className="size-5 text-brand-500" aria-hidden />
          {pf.safetySection}
        </h2>
        <div className="space-y-3">
          <Checkbox name="packaging_intact" defaultChecked={product?.packaging_intact} label={pf.packagingIntact} />
          <Checkbox name="labeling_present" defaultChecked={product?.labeling_present} label={pf.labelingPresent} />
          <Checkbox name="storage_confirmed" defaultChecked={product?.storage_confirmed} label={pf.storageConfirmed} />
        </div>
        <p className="mt-4 text-xs text-subtle">{pf.safetyNote}</p>
      </section>

      <div className="flex items-start gap-2 rounded-2xl bg-surface-2 p-4 text-xs leading-relaxed text-muted">
        <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
        {pf.moderationNote}
      </div>

      {state.error ? <FormMessage state={state} /> : null}
      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <SubmitButton name="intent" value="draft" variant="secondary" size="lg" pendingLabel={t.common.saving}>
          <Save className="size-4" aria-hidden />
          {pf.saveDraft}
        </SubmitButton>
        <SubmitButton name="intent" value="publish" size="lg" pendingLabel={t.common.saving}>
          <Send className="size-4" aria-hidden />
          {pf.publish}
        </SubmitButton>
      </div>
    </Pending>
    </form>
  );
}
