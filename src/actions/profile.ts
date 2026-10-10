"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { CITY_SLUGS, LOCALE_COOKIE } from "@/lib/constants";
import { errorText } from "@/lib/errors";
import { getI18n } from "@/lib/i18n/server";
import { createClient } from "@/lib/supabase/server";
import { fieldErrors, formToObject, PHONE_RE } from "@/lib/validation";
import type { ActionState } from "@/lib/types";

export async function updateProfile(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { t } = await getI18n();
  const user = await getSessionUser();
  if (!user) return { ok: false, error: t.errors.AUTH_REQUIRED };

  const parsed = z
    .object({
      full_name: z.string().min(2, t.validation.min).max(120, t.validation.max),
      phone: z.union([z.literal(""), z.string().regex(PHONE_RE, t.validation.phone)]),
      city: z.union([z.literal(""), z.enum(CITY_SLUGS)]),
      locale: z.enum(["ru", "uz"]),
    })
    .safeParse(formToObject(formData));
  if (!parsed.success) return { ok: false, fieldErrors: fieldErrors(parsed.error), error: t.errors.VALIDATION };

  const supabase = await createClient();
  const v = parsed.data;
  const { error } = await supabase
    .from("profiles")
    .update({ full_name: v.full_name, phone: v.phone || null, city: v.city || null, locale: v.locale })
    .eq("id", user.id);
  if (error) return { ok: false, error: errorText(error, t) };

  (await cookies()).set(LOCALE_COOKIE, v.locale, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
  revalidatePath("/", "layout");
  return { ok: true, message: t.settings.saved };
}

export async function markNotificationsRead(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const supabase = await createClient();
  await supabase.rpc("mark_notifications_read", z.uuid().safeParse(id).success ? { p_id: id } : {});
  revalidatePath("/", "layout");
}
