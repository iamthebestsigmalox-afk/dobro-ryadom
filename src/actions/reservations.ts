"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { codeText, errorText } from "@/lib/errors";
import { fromDateTimeLocal } from "@/lib/format";
import { getI18n } from "@/lib/i18n/server";
import { createClient } from "@/lib/supabase/server";
import { checkbox, fieldErrors, formToObject } from "@/lib/validation";
import type { ActionState } from "@/lib/types";

const uuid = z.uuid();

export async function reserveProduct(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { t } = await getI18n();
  const user = await getSessionUser();
  if (!user) return { ok: false, error: t.errors.AUTH_REQUIRED };

  const parsed = z
    .object({
      product_id: uuid,
      quantity: z.coerce.number(t.validation.number).positive(t.validation.positive).max(100000, t.validation.max),
      pickup_at: z.string().min(1, t.validation.date),
      needs_delivery: checkbox,
      cold_chain: checkbox,
      comment: z.string().max(500, t.validation.max).optional(),
    })
    .safeParse(formToObject(formData));
  if (!parsed.success) return { ok: false, fieldErrors: fieldErrors(parsed.error), error: t.errors.VALIDATION };

  const pickupAt = fromDateTimeLocal(parsed.data.pickup_at);
  if (!pickupAt) return { ok: false, fieldErrors: { pickup_at: t.validation.date } };

  // Права, лимиты и защита от двойного резервирования проверяются в RPC на сервере БД
  const supabase = await createClient();
  const { error } = await supabase.rpc("reserve_product", {
    p_product_id: parsed.data.product_id,
    p_quantity: parsed.data.quantity,
    p_pickup_at: pickupAt,
    p_needs_delivery: parsed.data.needs_delivery,
    p_comment: parsed.data.comment || undefined,
    p_cold_chain_confirmed: parsed.data.cold_chain,
  });
  if (error) return { ok: false, error: errorText(error, t) };

  revalidatePath(`/catalog/${parsed.data.product_id}`);
  revalidatePath("/dashboard/recipient", "layout");
  return { ok: true, message: t.booking.success };
}

const ACTIONS = ["confirm", "reject", "hand_over", "cancel", "confirm_receipt"] as const;

export async function reservationAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { t } = await getI18n();
  const user = await getSessionUser();
  if (!user) return { ok: false, error: t.errors.AUTH_REQUIRED };

  const parsed = z
    .object({
      id: uuid,
      action: z.enum(ACTIONS),
      note: z.string().max(1000, t.validation.max).optional(),
      boxes: z
        .string()
        .optional()
        .transform((v) => (v ? Number(v) : undefined))
        .pipe(z.number().int().min(1).max(1000).optional()),
      share_story: checkbox,
    })
    .safeParse(formToObject(formData));
  if (!parsed.success) return { ok: false, fieldErrors: fieldErrors(parsed.error), error: t.errors.VALIDATION };

  const v = parsed.data;
  if (v.action === "reject" && !v.note) return { ok: false, fieldErrors: { note: t.validation.required }, error: codeText("REASON_REQUIRED", t) };

  const supabase = await createClient();
  const { error } = await supabase.rpc("reservation_action", {
    p_reservation_id: v.id,
    p_action: v.action,
    p_note: v.note || undefined,
    p_boxes: v.boxes,
    p_share_story: v.share_story,
  });
  if (error) return { ok: false, error: errorText(error, t) };

  revalidatePath("/dashboard", "layout");
  revalidatePath("/");
  return { ok: true, message: t.common.saved };
}
