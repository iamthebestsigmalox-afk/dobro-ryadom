"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { errorText } from "@/lib/errors";
import { getI18n } from "@/lib/i18n/server";
import { createClient } from "@/lib/supabase/server";
import { formToObject } from "@/lib/validation";
import type { ActionState } from "@/lib/types";

export async function deliveryAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { t } = await getI18n();
  const parsed = z
    .object({
      id: z.uuid(),
      action: z.enum(["claim", "release", "picked_up", "delivered"]),
      note: z.string().max(500, t.validation.max).optional(),
    })
    .safeParse(formToObject(formData));
  if (!parsed.success) return { ok: false, error: t.errors.VALIDATION };

  const supabase = await createClient();
  // Проверка роли, верификации волонтёра и атомарный захват задачи — в RPC
  const { error } =
    parsed.data.action === "claim"
      ? await supabase.rpc("claim_delivery", { p_delivery_id: parsed.data.id })
      : await supabase.rpc("delivery_action", { p_delivery_id: parsed.data.id, p_action: parsed.data.action, p_note: parsed.data.note || undefined });
  if (error) return { ok: false, error: errorText(error, t) };

  revalidatePath("/dashboard", "layout");
  return { ok: true, message: t.common.saved };
}
