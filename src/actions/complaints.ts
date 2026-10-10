"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { COMPLAINT_REASONS } from "@/lib/constants";
import { errorText } from "@/lib/errors";
import { getI18n } from "@/lib/i18n/server";
import { createClient } from "@/lib/supabase/server";
import { fieldErrors, formToObject } from "@/lib/validation";
import type { ActionState } from "@/lib/types";

export async function fileComplaint(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { t } = await getI18n();
  const user = await getSessionUser();
  if (!user) return { ok: false, error: t.complaint.loginRequired };

  const parsed = z
    .object({
      product_id: z.uuid(),
      reason: z.enum(COMPLAINT_REASONS, t.validation.required),
      details: z.string().min(10, t.validation.min).max(2000, t.validation.max),
    })
    .safeParse(formToObject(formData));
  if (!parsed.success) return { ok: false, fieldErrors: fieldErrors(parsed.error), error: t.errors.VALIDATION };

  const supabase = await createClient();
  const { error } = await supabase.from("complaints").insert({
    reporter_id: user.id,
    product_id: parsed.data.product_id,
    reason: parsed.data.reason,
    details: parsed.data.details,
  });
  if (error) return { ok: false, error: errorText(error, t) };

  revalidatePath(`/catalog/${parsed.data.product_id}`);
  return { ok: true, message: t.complaint.success };
}
