"use server";

import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { dashboardPath } from "@/lib/auth";
import { getI18n } from "@/lib/i18n/server";
import { errorText } from "@/lib/errors";
import { fieldErrors, formToObject, orgSchema, registerSchema } from "@/lib/validation";
import type { ActionState, UserRole } from "@/lib/types";

async function siteUrl() {
  const fromEnv = process.env.NEXT_PUBLIC_SITE_URL;
  if (fromEnv) return fromEnv.replace(/\/$/, "");
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? "http";
  return `${proto}://${host}`;
}

// Разрешаем переход только на внутренние пути
function safeNext(next: string | undefined | null): string | null {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return null;
  return next;
}

export async function signIn(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { t } = await getI18n();
  const data = formToObject(formData);
  const parsed = z
    .object({ email: z.email(t.validation.email), password: z.string().min(1, t.validation.required) })
    .safeParse(data);
  if (!parsed.success) return { ok: false, fieldErrors: fieldErrors(parsed.error), error: t.errors.VALIDATION };

  const supabase = await createClient();
  const { data: auth, error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error || !auth.user) return { ok: false, error: errorText(error, t) };

  const { data: profile } = await supabase.from("profiles").select("role").eq("id", auth.user.id).single();
  redirect(safeNext(data.next) ?? dashboardPath((profile?.role ?? "volunteer") as UserRole));
}

export async function signUp(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { t, locale } = await getI18n();
  const data = formToObject(formData);

  // Ловушка для ботов: скрытое поле должно остаться пустым
  if (data.website) return { ok: false, error: t.errors.GENERIC };

  const base = registerSchema(t).safeParse(data);
  const role = data.role as UserRole;
  const org = role === "donor" || role === "recipient" ? orgSchema(t, role).safeParse(data) : null;

  const errors = {
    ...(base.success ? {} : fieldErrors(base.error)),
    ...(org && !org.success ? fieldErrors(org.error) : {}),
  };
  if (!base.success || (org && !org.success)) return { ok: false, fieldErrors: errors, error: t.errors.VALIDATION };

  const v = base.data;
  const orgData = org?.success
    ? {
        org_type: org.data.org_type,
        name: org.data.org_name,
        legal_name: org.data.legal_name,
        tax_id: org.data.tax_id,
        city: org.data.city,
        address: org.data.address,
        working_hours: org.data.working_hours ?? "",
        description: org.data.description ?? "",
        lat: org.data.lat ?? "",
        lng: org.data.lng ?? "",
        contact_name: v.full_name,
        contact_phone: v.phone,
      }
    : undefined;

  const supabase = await createClient();
  const { data: auth, error } = await supabase.auth.signUp({
    email: v.email,
    password: v.password,
    options: {
      emailRedirectTo: `${await siteUrl()}/auth/callback?next=/dashboard`,
      data: { role: v.role, full_name: v.full_name, phone: v.phone, city: v.city, locale, ...(orgData ? { org: orgData } : {}) },
    },
  });
  if (error) return { ok: false, error: errorText(error, t) };

  // Supabase не раскрывает, существует ли e-mail: пустой identities означает повторную регистрацию
  if (auth.user && auth.user.identities && auth.user.identities.length === 0) {
    return { ok: false, error: t.errors.USER_EXISTS };
  }

  if (auth.session) redirect(dashboardPath(v.role));
  return { ok: true, data: { checkEmail: v.email } };
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}

export async function requestPasswordReset(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { t } = await getI18n();
  const parsed = z.object({ email: z.email(t.validation.email) }).safeParse(formToObject(formData));
  if (!parsed.success) return { ok: false, fieldErrors: fieldErrors(parsed.error) };

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${await siteUrl()}/auth/callback?next=/reset-password`,
  });
  // Не раскрываем, существует ли аккаунт; показываем ошибку только при ограничении частоты
  if (error && error.status === 429) return { ok: false, error: t.errors.RATE_LIMIT };
  return { ok: true, message: t.auth.forgotSuccess };
}

export async function updatePassword(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { t } = await getI18n();
  const parsed = z
    .object({
      password: z
        .string()
        .min(8, t.validation.password)
        .max(72, t.validation.max)
        .regex(/[A-Za-zА-Яа-яЁё]/, t.validation.password)
        .regex(/\d/, t.validation.password),
    })
    .safeParse(formToObject(formData));
  if (!parsed.success) return { ok: false, fieldErrors: fieldErrors(parsed.error) };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: t.errors.AUTH_REQUIRED };

  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) return { ok: false, error: errorText(error, t) };
  return { ok: true, message: t.auth.resetSuccess };
}
