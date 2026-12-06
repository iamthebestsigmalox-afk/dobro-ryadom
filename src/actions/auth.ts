"use server";

import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { dashboardPath } from "@/lib/auth";
import { clearRecoveryCookie, hasRecoveryCookie } from "@/lib/recovery-cookie";
import { getI18n } from "@/lib/i18n/server";
import { fmt } from "@/lib/i18n";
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

  // Пароли читаем из FormData без trim: пробелы в пароле значимы.
  const read = (key: string) => {
    const value = formData.get(key);
    return typeof value === "string" ? value : "";
  };

  // "change" — смена пароля в настройках (нужен текущий пароль).
  // "reset" — установка нового пароля по ссылке восстановления (пользователь уже авторизован ссылкой).
  const mode = read("mode") === "reset" ? "reset" : "change";
  const currentPassword = read("current-password");
  const newPassword = read("new-password");
  const confirmPassword = read("confirm-password");

  const parsed = z
    .object({
      newPassword: z.string().min(4, t.validation.password).max(72, t.validation.max),
      confirmPassword: z.string().min(1, t.validation.required),
    })
    .safeParse({ newPassword, confirmPassword });

  if (!parsed.success) return { ok: false, fieldErrors: fieldErrors(parsed.error) };

  if (mode === "change" && !currentPassword) {
    return { ok: false, fieldErrors: { current: t.validation.required } };
  }

  if (newPassword !== confirmPassword) {
    return { ok: false, fieldErrors: { confirm: t.auth.passwordsDoNotMatch } };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: t.errors.AUTH_REQUIRED };

  try {
    if (mode === "reset") {
      // mode из FormData — не доказательство права на сброс. Требуем
      // подписанный серверный маркер, который ставится только после
      // проверки recovery-ссылки в /auth/callback или /auth/confirm.
      // Обычная авторизованная сессия этот режим использовать не может.
      if (!(await hasRecoveryCookie(user.id))) {
        return { ok: false, error: t.auth.resetLinkInvalid };
      }
    } else {
      if (currentPassword === newPassword) {
        return { ok: false, fieldErrors: { new: t.auth.passwordSameAsCurrent } };
      }

      // Повторная аутентификация: подтверждаем, что пользователь знает текущий пароль.
      // Активной сессии недостаточно.
      if (!user.email) return { ok: false, error: t.auth.authError };
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: user.email,
        password: currentPassword,
      });
      if (signInError) {
        return { ok: false, fieldErrors: { current: t.auth.incorrectCurrentPassword } };
      }
    }

    // Атомарно резервируем слот смены пароля в защищённой таблице.
    // Проверка и захват выполняются одной операцией в БД, поэтому два
    // параллельных запроса не могут одновременно пройти кулдаун даже на
    // разных инстансах Vercel. Таблица недоступна anon/authenticated.
    const admin = createAdminClient();
    const { data: claimData, error: claimError } = await admin.rpc("claim_password_change", {
      p_user_id: user.id,
    });

    if (claimError) {
      console.error("password cooldown claim failed");
      return { ok: false, error: t.auth.passwordChangeError };
    }

    const claim = (Array.isArray(claimData) ? claimData[0] : claimData) as
      | { allowed?: boolean; retry_after_seconds?: number; claim_token?: string | null }
      | null;

    if (!claim?.allowed || !claim.claim_token) {
      const seconds = claim?.retry_after_seconds ?? 5 * 60;
      const minutes = Math.max(1, Math.ceil(seconds / 60));
      return { ok: false, error: fmt(t.auth.passwordChangeTooFrequent, { minutes }) };
    }

    // Сам пароль передаётся только в Supabase Auth. В приложении, логах
    // и базе данных он не сохраняется.
    const { error } = await supabase.auth.updateUser({ password: newPassword });

    if (error) {
      // Слот освобождаем только при явном отказе (4xx), когда пароль точно
      // не изменён. При 5xx/сетевой ошибке состояние неизвестно, поэтому
      // безопаснее оставить резерв и закрыть повтор на кулдаун.
      if (error.status && error.status >= 400 && error.status < 500) {
        await admin.rpc("release_password_change", {
          p_user_id: user.id,
          p_claim_token: claim.claim_token,
        });
      }

      const message =
        error.status === 429
          ? fmt(t.auth.passwordChangeTooFrequent, { minutes: 5 })
          : t.auth.passwordChangeError;
      return { ok: false, error: message };
    }

    // Фиксируем время успешной смены: именно оно задаёт следующий кулдаун.
    const { error: confirmError } = await admin.rpc("confirm_password_change", {
      p_user_id: user.id,
      p_claim_token: claim.claim_token,
    });
    if (confirmError) {
      // Пароль уже изменён, поэтому не показываем пользователю ложную ошибку.
      console.error("password cooldown confirm failed");
    }

    // Одноразовость: после успешного сброса маркер удаляем. Повторный сброс
    // потребует новой recovery-ссылки.
    if (mode === "reset") await clearRecoveryCookie();

    return { ok: true, message: t.auth.passwordChanged };
  } catch {
    // Не выводим объект ошибки: в нём могут быть детали запроса.
    console.error("updatePassword failed");
    return { ok: false, error: t.auth.authError };
  }
}
