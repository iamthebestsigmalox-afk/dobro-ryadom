import { z } from "zod";
import { CITY_SLUGS, DONOR_TYPES, RECIPIENT_TYPES } from "@/lib/constants";
import type { Dictionary } from "@/lib/i18n";

export const PHONE_RE = /^\+?[0-9 ()-]{7,20}$/;
export const TAX_ID_RE = /^[0-9]{9}([0-9]{5})?$/;

export function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".");
    if (key && !out[key]) out[key] = issue.message;
  }
  return out;
}

// FormData → объект строк (чекбоксы: "on" → true)
export function formToObject(formData: FormData): Record<string, string> {
  const out: Record<string, string> = {};
  formData.forEach((value, key) => {
    if (typeof value === "string" && !key.startsWith("$ACTION")) out[key] = value.trim();
  });
  return out;
}

export const optionalText = (max: number, t: Dictionary) =>
  z
    .string()
    .max(max, t.validation.max)
    .optional()
    .transform((v) => (v ? v : null));

export const optionalNumber = z
  .string()
  .optional()
  .transform((v, ctx) => {
    if (v === undefined || v === "") return null;
    const n = Number(v.replace(",", "."));
    if (!Number.isFinite(n)) {
      ctx.addIssue({ code: "custom", message: "NaN" });
      return z.NEVER;
    }
    return n;
  });

export const checkbox = z
  .string()
  .optional()
  .transform((v) => v === "on" || v === "true");

export function orgSchema(t: Dictionary, kind: "donor" | "recipient") {
  const types = kind === "donor" ? DONOR_TYPES : RECIPIENT_TYPES;
  return z.object({
    org_type: z.enum(types as unknown as [string, ...string[]], t.validation.required),
    org_name: z.string().min(2, t.validation.min).max(160, t.validation.max),
    legal_name: z.string().min(2, t.validation.min).max(200, t.validation.max),
    tax_id: z.string().regex(TAX_ID_RE, t.validation.taxId),
    city: z.enum(CITY_SLUGS, t.validation.required),
    address: z.string().min(5, t.validation.min).max(300, t.validation.max),
    working_hours: optionalText(200, t),
    description: optionalText(2000, t),
    lat: optionalNumber,
    lng: optionalNumber,
  });
}

export function registerSchema(t: Dictionary) {
  return z.object({
    role: z.enum(["donor", "recipient", "volunteer"], t.validation.required),
    full_name: z.string().min(2, t.validation.min).max(120, t.validation.max),
    phone: z.string().regex(PHONE_RE, t.validation.phone),
    email: z.email(t.validation.email).max(254, t.validation.max),
    password: z
      .string()
      .min(8, t.validation.password)
      .max(72, t.validation.max)
      .regex(/[A-Za-zА-Яа-яЁё]/, t.validation.password)
      .regex(/\d/, t.validation.password),
    city: z.enum(CITY_SLUGS, t.validation.required),
    agree: z.literal("on", t.validation.agree),
  });
}
