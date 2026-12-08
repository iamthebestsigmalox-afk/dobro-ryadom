"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { MAX_PHOTOS, PHOTO_BUCKET } from "@/lib/constants";
import { codeText, errorText } from "@/lib/errors";
import { getI18n } from "@/lib/i18n/server";
import { parseProductForm } from "@/lib/product-input";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { checkImage } from "@/lib/upload";
import type { ActionState } from "@/lib/types";

// Администраторское создание продукта от имени проверенной организации.
// Права проверяются здесь и повторно в RPC admin_create_product().
export async function adminSaveProduct(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { t } = await getI18n();
  const user = await getSessionUser();
  if (!user || user.profile.role !== "admin" || user.profile.is_blocked) {
    return { ok: false, error: t.errors.FORBIDDEN };
  }

  const orgId = String(formData.get("organization_id") ?? "");
  if (!z.uuid().safeParse(orgId).success) return { ok: false, error: t.errors.VALIDATION };

  // Организацию читаем под сессией администратора: RLS разрешает ему видеть все.
  const supabase = await createClient();
  const { data: org } = await supabase
    .from("organizations")
    .select("id, kind, status")
    .eq("id", orgId)
    .maybeSingle();
  if (!org || (org.kind !== "donor" && org.kind !== "recipient") || org.status !== "verified") {
    return { ok: false, error: t.errors.ORG_NOT_VERIFIED };
  }

  const parsed = parseProductForm(formData, t);
  if (!parsed.ok) return parsed.state;
  const { data: v, row } = parsed;

  // Администраторский путь — только создание. Редактирование чужих
  // продуктов выполняется через модерацию и не входит в эту операцию.
  if (v.id) return { ok: false, error: t.errors.FORBIDDEN };

  // Оставляем только фото в папке выбранной организации или https-ссылки.
  const keep = formData
    .getAll("photos_keep")
    .map(String)
    .filter((p) => p.startsWith(`${orgId}/`) || p.startsWith("https://"));
  const files = formData.getAll("photos_new").filter((f): f is File => f instanceof File && f.size > 0);
  if (keep.length + files.length > MAX_PHOTOS) return { ok: false, error: t.errors.TOO_MANY_PHOTOS };

  let admin: ReturnType<typeof createAdminClient>;
  try {
    admin = createAdminClient();
  } catch {
    return { ok: false, error: t.errors.NOT_CONFIGURED };
  }

  const uploaded: string[] = [];
  for (const file of files) {
    const checked = await checkImage(file);
    if (typeof checked === "string") {
      if (uploaded.length) await admin.storage.from(PHOTO_BUCKET).remove(uploaded);
      return { ok: false, error: codeText(checked, t) };
    }
    const path = `${orgId}/${randomUUID()}.${checked.ext}`;
    const { error } = await admin.storage.from(PHOTO_BUCKET).upload(path, checked.bytes, { contentType: checked.type, upsert: false });
    if (error) {
      if (uploaded.length) await admin.storage.from(PHOTO_BUCKET).remove(uploaded);
      return { ok: false, error: t.errors.UPLOAD_FAILED };
    }
    uploaded.push(path);
  }

  const photos = [...keep, ...uploaded];
  const { error } = await supabase.rpc("admin_create_product", {
    p_org_id: orgId,
    p_intent: v.intent,
    p_title: row.title,
    p_description: row.description,
    p_category_id: row.category_id,
    p_quantity: row.quantity,
    p_unit: row.unit,
    p_weight_kg: row.weight_kg,
    p_boxes_count: row.boxes_count,
    p_production_date: row.production_date,
    p_expiry_date: row.expiry_date,
    p_expiry_kind: row.expiry_kind,
    p_storage: row.storage,
    p_temp_min: row.temp_min,
    p_temp_max: row.temp_max,
    p_allergens: row.allergens,
    p_city: row.city,
    p_pickup_address: row.pickup_address,
    p_lat: row.lat,
    p_lng: row.lng,
    p_pickup_from: row.pickup_from,
    p_pickup_until: row.pickup_until,
    p_pickup_notes: row.pickup_notes,
    p_photos: photos,
    p_packaging_intact: row.packaging_intact,
    p_labeling_present: row.labeling_present,
    p_storage_confirmed: row.storage_confirmed,
  });

  if (error) {
    // Загрузка прошла, но продукт не создан — не оставляем мусор в Storage.
    if (uploaded.length) await admin.storage.from(PHOTO_BUCKET).remove(uploaded);
    return { ok: false, error: errorText(error, t) };
  }

  revalidatePath("/admin", "layout");
  revalidatePath("/catalog");
  revalidatePath("/");
  const saved = v.intent === "publish" ? "published" : "draft";
  redirect(`/admin/products?status=all&saved=${saved}`);
}
