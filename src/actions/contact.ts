"use server";

import { headers } from "next/headers";
import { z } from "zod";
import { CITY_SLUGS } from "@/lib/constants";
import { getI18n } from "@/lib/i18n/server";
import { createClient } from "@/lib/supabase/server";
import { fieldErrors, formToObject, PHONE_RE } from "@/lib/validation";
import type { ActionState } from "@/lib/types";

// Простое ограничение частоты по IP (на один экземпляр сервера)
const hits = new Map<string, number[]>();
function rateLimited(key: string, limit = 3, windowMs = 10 * 60_000): boolean {
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  recent.push(now);
  hits.set(key, recent);
  return recent.length > limit;
}

export async function submitContactRequest(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { t } = await getI18n();
  const data = formToObject(formData);
  if (data.website) return { ok: true, message: t.home.contact.success };

  const parsed = z
    .object({
      name: z.string().min(2, t.validation.min).max(120, t.validation.max),
      organization: z.string().max(160, t.validation.max).optional(),
      phone: z.string().regex(PHONE_RE, t.validation.phone),
      email: z.union([z.literal(""), z.email(t.validation.email)]).optional(),
      city: z.union([z.literal(""), z.enum(CITY_SLUGS)]).optional(),
      kind: z.enum(["store", "charity", "volunteer", "partner", "other"]),
      message: z.string().max(2000, t.validation.max).optional(),
    })
    .safeParse(data);
  if (!parsed.success) return { ok: false, fieldErrors: fieldErrors(parsed.error), error: t.errors.VALIDATION };

  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? h.get("x-real-ip") ?? "local";
  if (rateLimited(`contact:${ip}`)) return { ok: false, error: t.errors.RATE_LIMIT };

  const v = parsed.data;
  const supabase = await createClient();
  const { error } = await supabase.from("contact_requests").insert({
    name: v.name,
    organization: v.organization || null,
    phone: v.phone,
    email: v.email || null,
    city: v.city || null,
    kind: v.kind,
    message: v.message || null,
  });
  if (error) return { ok: false, error: t.errors.GENERIC };
  return { ok: true, message: t.home.contact.success };
}
