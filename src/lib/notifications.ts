import { cityName, type Locale } from "@/lib/constants";
import { localized } from "@/lib/content-i18n";
import { formatDateTime, formatNumber } from "@/lib/format";
import { fmt, type Dictionary } from "@/lib/i18n";

type Payload = Record<string, unknown>;

// Текст уведомления собирается на клиенте языка пользователя из типа и параметров
export function notificationText(type: string, payload: Payload, t: Dictionary, locale: Locale): string {
  const p: Record<string, string> = {};
  for (const [k, v] of Object.entries(payload ?? {})) p[k] = v === null || v === undefined ? "" : String(v);

  // Названия товаров и организаций (title, donor, recipient, org_name…) — на языке интерфейса
  for (const k of Object.keys(p)) if (p[k]) p[k] = localized(p[k], locale);
  if (p.unit) p.unit = t.units[p.unit as keyof Dictionary["units"]] ?? p.unit;
  if (p.quantity) p.quantity = formatNumber(Number(p.quantity), locale, 2);
  if (p.city) p.city = cityName(p.city, locale);
  if (p.pickup_at) p.pickup_at = formatDateTime(p.pickup_at, locale);
  if (type === "complaint_new" && p.reason) p.reason = t.complaintReasons[p.reason as keyof Dictionary["complaintReasons"]] ?? p.reason;
  if (p.note === "withdrawn" || p.note === "blocked_by_moderator") p.note = "";
  if (p.reason === "blocked_by_moderator") p.reason = "";

  let key = type;
  if (type === "product_safety_alert" && p.stage === "cancelled") key = "product_safety_cancelled";
  const template = t.notifications[key as keyof Dictionary["notifications"]] ?? t.notifications.fallback;
  return fmt(template, p).replace(/\s+\./g, ".").replace(/:\s*$/, "").trim();
}