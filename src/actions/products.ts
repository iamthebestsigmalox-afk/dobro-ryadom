"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { MAX_PHOTOS, PHOTO_BUCKET } from "@/lib/constants";
import { codeText, errorText } from "@/lib/errors";
import { getI18n } from "@/lib/i18n/server";
import { createClient } from "@/lib/supabase/server";
import { checkImage } from "@/lib/upload";
import { parseProductForm } from "@/lib/product-input";
import { formToObject } from "@/lib/validation";
import type { ActionState } from "@/lib/types";

export async function saveProduct(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { t } = await getI18n();
  const user = await getSessionUser();
  if (!user) return { ok: false, error: t.errors.AUTH_REQUIRED };
  // Публиковать может владелец организации любого типа: и магазин, и получатель.
  if ((user.profile.role !== "donor" && user.profile.role !== "recipient") || !user.org) {
    return { ok: false, error: t.errors.FORBIDDEN };
  }

  const parsed = parseProductForm(formData, t);
  if (!parsed.ok) return parsed.state;
  const { data: v, row } = parsed;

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
    if (typeof checked === "string") {
      if (uploaded.length) await supabase.storage.from(PHOTO_BUCKET).remove(uploaded);
      return { ok: false, error: codeText(checked, t) };
    }
    const path = `${orgId}/${randomUUID()}.${checked.ext}`;
    const { error } = await supabase.storage.from(PHOTO_BUCKET).upload(path, checked.bytes, { contentType: checked.type, upsert: false });
    if (error) {
      if (uploaded.length) await supabase.storage.from(PHOTO_BUCKET).remove(uploaded);
      return { ok: false, error: t.errors.UPLOAD_FAILED };
    }
    uploaded.push(path);
  }

  const productRow = { ...row, photos: [...keep, ...uploaded] };

  // Финальные проверки безопасности выполняет триггер validate_product в БД
  const result = v.id
    ? await supabase.from("products").update(productRow).eq("id", v.id).select("id, status").single()
    : await supabase.from("products").insert({ ...productRow, organization_id: orgId }).select("id, status").single();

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
