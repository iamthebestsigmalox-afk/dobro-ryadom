import type { Dictionary } from "@/lib/i18n";

type ErrorLike = { message?: string; code?: string; status?: number } | null | undefined;

const AUTH_CODES: Record<string, string> = {
  invalid_credentials: "INVALID_CREDENTIALS",
  email_not_confirmed: "EMAIL_NOT_CONFIRMED",
  user_already_exists: "USER_EXISTS",
  email_exists: "USER_EXISTS",
  weak_password: "WEAK_PASSWORD",
  over_request_rate_limit: "RATE_LIMIT",
  over_email_send_rate_limit: "RATE_LIMIT",
};

// Преобразует ошибку Supabase/PostgREST/Auth в код из словаря errors
export function errorCode(err: ErrorLike, t: Dictionary): string {
  if (!err) return "GENERIC";
  const message = (err.message ?? "").trim();
  if (message in t.errors) return message;
  if (err.code && AUTH_CODES[err.code]) return AUTH_CODES[err.code];
  if (/invalid login credentials/i.test(message)) return "INVALID_CREDENTIALS";
  if (/already registered/i.test(message)) return "USER_EXISTS";
  switch (err.code) {
    case "42501":
      return "FORBIDDEN";
    case "23505":
      return "VALIDATION";
    case "23503":
      return "CATEGORY_IN_USE";
    case "23514":
    case "23502":
    case "22P02":
    case "22007":
    case "22008":
      return "VALIDATION";
  }
  if (err.status === 429) return "RATE_LIMIT";
  return "GENERIC";
}

export function errorText(err: ErrorLike, t: Dictionary): string {
  const code = errorCode(err, t);
  return t.errors[code as keyof Dictionary["errors"]] ?? t.errors.GENERIC;
}

export function codeText(code: string, t: Dictionary): string {
  return t.errors[code as keyof Dictionary["errors"]] ?? t.errors.GENERIC;
}
