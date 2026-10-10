import { TIMEZONE, type Locale } from "@/lib/constants";
import { fmt, intlLocale, type Dictionary } from "@/lib/i18n";

export function formatDate(value: string | Date | null | undefined, locale: Locale): string {
  if (!value) return "";
  const date = typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(`${value}T12:00:00+05:00`) : new Date(value);
  return new Intl.DateTimeFormat(intlLocale(locale), {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: TIMEZONE,
  }).format(date);
}

export function formatShortDate(value: string | Date | null | undefined, locale: Locale): string {
  if (!value) return "";
  const date = typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(`${value}T12:00:00+05:00`) : new Date(value);
  return new Intl.DateTimeFormat(intlLocale(locale), { day: "2-digit", month: "2-digit", year: "numeric", timeZone: TIMEZONE }).format(date);
}

export function formatDateTime(value: string | Date | null | undefined, locale: Locale): string {
  if (!value) return "";
  return new Intl.DateTimeFormat(intlLocale(locale), {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: TIMEZONE,
  }).format(new Date(value));
}

export function formatTime(value: string | Date | null | undefined, locale: Locale): string {
  if (!value) return "";
  return new Intl.DateTimeFormat(intlLocale(locale), { hour: "2-digit", minute: "2-digit", timeZone: TIMEZONE }).format(
    new Date(value),
  );
}

// Окно получения: «12 окт., 09:00 — 18:00» или с датой окончания, если дни различаются
export function formatWindow(from: string, until: string, locale: Locale): string {
  const a = new Date(from);
  const b = new Date(until);
  const sameDay = toTashkentDate(a) === toTashkentDate(b);
  return sameDay
    ? `${formatDateTime(a, locale)} — ${formatTime(b, locale)}`
    : `${formatDateTime(a, locale)} — ${formatDateTime(b, locale)}`;
}

export function formatNumber(value: number | string | null | undefined, locale: Locale, digits = 0): string {
  const num = Number(value ?? 0);
  return new Intl.NumberFormat(intlLocale(locale), { maximumFractionDigits: digits }).format(num);
}

export function formatQuantity(value: number | string, unit: string, locale: Locale, t: Dictionary): string {
  const unitLabel = t.units[unit as keyof Dictionary["units"]] ?? unit;
  return `${formatNumber(value, locale, 2)} ${unitLabel}`;
}

// Дата в Ташкенте в формате YYYY-MM-DD
export function toTashkentDate(date: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TIMEZONE }).format(date);
}

export function daysUntil(expiryDate: string): number {
  const today = new Date(`${toTashkentDate()}T00:00:00Z`).getTime();
  const target = new Date(`${expiryDate}T00:00:00Z`).getTime();
  return Math.round((target - today) / 86_400_000);
}

export type ExpiryTone = "danger" | "warning" | "ok";

export function expiryInfo(expiryDate: string, t: Dictionary): { label: string; tone: ExpiryTone; days: number } {
  const days = daysUntil(expiryDate);
  if (days < 0) return { label: t.expiry.expired, tone: "danger", days };
  if (days === 0) return { label: t.expiry.today, tone: "danger", days };
  if (days === 1) return { label: t.expiry.tomorrow, tone: "warning", days };
  return { label: fmt(t.expiry.inDays, { n: days }), tone: days <= 3 ? "warning" : "ok", days };
}

export function temperatureLabel(storage: string, min: number | null, max: number | null): string {
  if (storage === "ambient") return "";
  const fmtT = (v: number) => `${v > 0 ? "+" : v < 0 ? "−" : ""}${Math.abs(v)} °C`;
  if (min !== null && max !== null) return `${fmtT(min)} … ${fmtT(max)}`;
  if (max !== null) return `≤ ${fmtT(max)}`;
  return "";
}

// Значение для <input type="datetime-local"> в часовом поясе Ташкента
export function toDateTimeLocal(value: string | Date | null | undefined): string {
  if (!value) return "";
  const date = new Date(value);
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "00";
  return `${get("year")}-${get("month")}-${get("day")}T${get("hour")}:${get("minute")}`;
}

// Обратное преобразование: локальное время Ташкента (UTC+5, без перехода на летнее время) → ISO
export function fromDateTimeLocal(value: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return null;
  const date = new Date(`${value}:00+05:00`);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}
