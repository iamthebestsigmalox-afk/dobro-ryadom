"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { CITY_SLUGS, MAX_PHOTOS, PHOTO_BUCKET, STORAGE_TYPES, UNITS } from "@/lib/constants";
import { codeText, errorText } from "@/lib/errors";
import { fromDateTimeLocal } from "@/lib/format";
import { getI18n } from "@/lib/i18n/server";
import { createClient } from "@/lib/supabase/server";
import { checkImage } from "@/lib/upload";
import { checkbox, fieldErrors, formToObject, optionalNumber, optionalText } from "@/lib/validation";
import type { ActionState } from "@/lib/types";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export async function saveProduct(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { t } = await getI18n();
  const user = await getSessionUser();
  if (!user) return { ok: false, error: t.errors.AUTH_REQUIRED };
  if (user.profile.role !== "donor" || !user.org) return { ok: false, error: t.errors.FORBIDDEN };

  const raw = formToObject(formData);
  const schema = z.object({
    id: z.union([z.literal(""), z.uuid()]).optional(),
    intent: z.enum(["draft", "publish"]),
    title: z.string().min(3, t.validation.min).max(120, t.validation.max),
    description: optionalText(2000, t),
    category_id: z.coerce.number(t.validation.required).int().positive(t.validation.required),
    quantity: z.coerce.number(t.validation.number).positive(t.validation.positive).max(100000, t.validation.max),
    unit: z.enum(UNITS),
    weight_kg: optionalNumber,
    boxes_count: optionalNumber,
    expiry_date: z.string().regex(DATE_RE, t.validation.date),
    expiry_kind: z.enum(["use_by", "best_before"]),
    production_date: z
      .string()
      .optional()
      .transform((v) => (v && DATE_RE.test(v) ? v : null)),
    storage: z.enum(STORAGE_TYPES),
    temp_min: optionalNumber,
    temp_max: optionalNumber,
    allergens: optionalText(300, t),
    city: z.enum(CITY_SLUGS, t.validation.required),
    pickup_address: z.string().min(5, t.validation.min).max(300, t.validation.max),
    pickup_from: z.string().min(1, t.validation.date),
    pickup_until: z.string().min(1, t.validation.date),
    pickup_notes: optionalText(500, t),
    lat: optionalNumber,
    lng: optionalNumber,
    packaging_intact: checkbox,
    labeling_present: checkbox,
    storage_confirmed: checkbox,
  });
  const parsed = schema.safeParse(raw);
  if (!parsed.success) return { ok: false, fieldErrors: fieldErrors(parsed.error), error: t.errors.VALIDATION };
  const v = parsed.data;

  const pickupFrom = fromDateTimeLocal(v.pickup_from);
  const pickupUntil = fromDateTimeLocal(v.pickup_until);
  if (!pickupFrom) return { ok: false, fieldErrors: { pickup_from: t.validation.date }, error: t.errors.VALIDATION };
  if (!pickupUntil) return { ok: false, fieldErrors: { pickup_until: t.validation.date }, error: t.errors.VALIDATION };
  if (new Date(pickupUntil) <= new Date(pickupFrom)) {
    return { ok: false, fieldErrors: { pickup_until: t.validation.pickupOrder }, error: t.errors.VALIDATION };
  }
  if (["pcs", "box", "pack"].includes(v.unit) && !Number.isInteger(v.quantity)) {
    return { ok: false, fieldErrors: { quantity: t.errors.QUANTITY_INVALID }, error: t.errors.VALIDATION };
  }

  const supabase = await createClient();
  const orgId = user.org.id;

  // Существующий продукт: проверяем принадлежность через RLS
  let existingPhotos: string[] = [];
  if (v.id) {
    const { data: existing } = await supabase.from("products").select("id, photos, organization_id").eq("id", v.id).maybeSingle();
    if (!existing || existing.organization_id !== orgId) return { ok: false, error: t.errors.FORBIDDEN };
    existingPhotos = existing.photos;
  }

  // Оставляем только фото, которые уже принадлежали этому продукту
  const keep = formData
    .getAll("photos_keep")
    .map(String)
    .filter((p) => existingPhotos.includes(p));
  const files = formData.getAll("photos_new").filter((f): f is File => f instanceof File && f.size > 0);
  if (keep.length + files.length > MAX_PHOTOS) return { ok: false, error: t.errors.TOO_MANY_PHOTOS };

  const uploaded: string[] = [];
  for (const file of files) {
    const checked = await checkImage(file);
    if (typeof checked === "string") return { ok: false, error: codeText(checked, t) };
    const path = `${orgId}/${randomUUID()}.${checked.ext}`;
    const { error } = await supabase.storage.from(PHOTO_BUCKET).upload(path, checked.bytes, { contentType: checked.type, upsert: false });
    if (error) {
      if (uploaded.length) await supabase.storage.from(PHOTO_BUCKET).remove(uploaded);
      return { ok: false, error: t.errors.UPLOAD_FAILED };
    }
    uploaded.push(path);
  }

  const row = {
    title: v.title,
    description: v.description,
    category_id: v.category_id,
    quantity: v.quantity,
    quantity_available: v.quantity,
    unit: v.unit,
    weight_kg: v.unit === "kg" ? v.quantity : v.weight_kg,
    boxes_count: v.boxes_count === null ? null : Math.round(v.boxes_count),
    expiry_date: v.expiry_date,
    expiry_kind: v.expiry_kind,
    production_date: v.production_date,
    storage: v.storage,
    temp_min: v.storage === "ambient" ? null : v.temp_min,
    temp_max: v.storage === "ambient" ? null : v.temp_max,
    allergens: v.allergens,
    city: v.city,
    pickup_address: v.pickup_address,
    pickup_from: pickupFrom,
    pickup_until: pickupUntil,
    pickup_notes: v.pickup_notes,
    lat: v.lat,
    lng: v.lng,
    packaging_intact: v.packaging_intact,
    labeling_present: v.labeling_present,
    storage_confirmed: v.storage_confirmed,
    photos: [...keep, ...uploaded],
    status: v.intent === "publish" ? ("published" as const) : ("draft" as const),
  };

  // Финальные проверки безопасности выполняет триггер validate_product в БД
  const result = v.id
    ? await supabase.from("products").update(row).eq("id", v.id).select("id, status").single()
    : await supabase.from("products").insert({ ...row, organization_id: orgId }).select("id, status").single();

  if (result.error) {
    if (uploaded.length) await supabase.storage.from(PHOTO_BUCKET).remove(uploaded);
    return { ok: false, error: errorText(result.error, t) };
  }

  // Удаляем из хранилища фото, которые пользователь убрал
  const removed = existingPhotos.filter((p) => !keep.includes(p) && p.startsWith(`${orgId}/`));
  if (removed.length) await supabase.storage.from(PHOTO_BUCKET).remove(removed);

  revalidatePath("/dashboard/store", "layout");
  revalidatePath("/catalog");
  revalidatePath("/");
  const saved = result.data.status === "published" ? "published" : result.data.status === "pending_review" ? "review" : "draft";
  redirect(`/dashboard/store/products?saved=${saved}`);
}

export async function withdrawProduct(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { t } = await getI18n();
  const parsed = z.object({ id: z.uuid(), reason: z.string().max(500, t.validation.max).optional() }).safeParse(formToObject(formData));
  if (!parsed.success) return { ok: false, error: t.errors.VALIDATION };
  const supabase = await createClient();
  const { error } = await supabase.rpc("donor_withdraw_product", { p_product_id: parsed.data.id, p_reason: parsed.data.reason || undefined });
  if (error) return { ok: false, error: errorText(error, t) };
  revalidatePath("/dashboard/store", "layout");
  revalidatePath("/catalog");
  return { ok: true, message: t.common.saved };
}

export async function deleteDraft(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  if (!z.uuid().safeParse(id).success) return;
  const user = await getSessionUser();
  if (!user?.org) return;
  const supabase = await createClient();
  const { data } = await supabase.from("products").delete().eq("id", id).select("photos").maybeSingle();
  const own = (data?.photos ?? []).filter((p) => p.startsWith(`${user.org!.id}/`));
  if (own.length) await supabase.storage.from(PHOTO_BUCKET).remove(own);
  revalidatePath("/dashboard/store/products");
}
