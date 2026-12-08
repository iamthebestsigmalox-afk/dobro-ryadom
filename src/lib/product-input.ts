import { z } from "zod";
import { CITY_SLUGS, STORAGE_TYPES, UNITS } from "@/lib/constants";
import { fromDateTimeLocal } from "@/lib/format";
import type { Dictionary } from "@/lib/i18n";
import { checkbox, fieldErrors, formToObject, optionalNumber, optionalText } from "@/lib/validation";
import type { ActionState, Product } from "@/lib/types";

// Общая схема и сборка строки продукта для формы владельца организации
// и администраторского создания. Держит правила в одном месте.

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function productInputSchema(t: Dictionary) {
  return z.object({
    id: z.union([z.literal(""), z.uuid()]).optional(),
    intent: z.enum(["draft", "publish"]),
    title: z.string().min(3, t.validation.min).max(120, t.validation.max),
    description: optionalText(2000, t),
    category_id: z.coerce.number(t.validation.required).int().positive(t.validation.required),
    quantity: z.coerce.number(t.validation.number).positive(t.validation.positive).max(100000, t.validation.max),
    unit: z.enum(UNITS),
    weight_kg: optionalNumber,
    boxes_count: optionalNumber,
    expiry_date: z.string().regex(DATE_RE, t.validation.date),
    expiry_kind: z.enum(["use_by", "best_before"]),
    production_date: z
      .string()
      .optional()
      .transform((v) => (v && DATE_RE.test(v) ? v : null)),
    storage: z.enum(STORAGE_TYPES),
    temp_min: optionalNumber,
    temp_max: optionalNumber,
    allergens: optionalText(300, t),
    city: z.enum(CITY_SLUGS, t.validation.required),
    pickup_address: z.string().min(5, t.validation.min).max(300, t.validation.max),
    pickup_from: z.string().min(1, t.validation.date),
    pickup_until: z.string().min(1, t.validation.date),
    pickup_notes: optionalText(500, t),
    lat: optionalNumber,
    lng: optionalNumber,
    packaging_intact: checkbox,
    labeling_present: checkbox,
    storage_confirmed: checkbox,
  });
}

export type ProductInput = z.infer<ReturnType<typeof productInputSchema>>;

export type ProductRow = {
  title: string;
  description: string | null;
  category_id: number;
  quantity: number;
  quantity_available: number;
  unit: Product["unit"];
  weight_kg: number | null;
  boxes_count: number | null;
  expiry_date: string;
  expiry_kind: Product["expiry_kind"];
  production_date: string | null;
  storage: Product["storage"];
  temp_min: number | null;
  temp_max: number | null;
  allergens: string | null;
  city: string;
  pickup_address: string;
  pickup_from: string;
  pickup_until: string;
  pickup_notes: string | null;
  lat: number | null;
  lng: number | null;
  packaging_intact: boolean;
  labeling_present: boolean;
  storage_confirmed: boolean;
  status: "published" | "draft";
};

export function buildProductRow(v: ProductInput, pickupFrom: string, pickupUntil: string): ProductRow {
  return {
    title: v.title,
    description: v.description,
    category_id: v.category_id,
    quantity: v.quantity,
    quantity_available: v.quantity,
    unit: v.unit,
    weight_kg: v.unit === "kg" ? v.quantity : v.weight_kg,
    boxes_count: v.boxes_count === null ? null : Math.round(v.boxes_count),
    expiry_date: v.expiry_date,
    expiry_kind: v.expiry_kind,
    production_date: v.production_date,
    storage: v.storage,
    temp_min: v.storage === "ambient" ? null : v.temp_min,
    temp_max: v.storage === "ambient" ? null : v.temp_max,
    allergens: v.allergens,
    city: v.city,
    pickup_address: v.pickup_address,
    pickup_from: pickupFrom,
    pickup_until: pickupUntil,
    pickup_notes: v.pickup_notes,
    lat: v.lat,
    lng: v.lng,
    packaging_intact: v.packaging_intact,
    labeling_present: v.labeling_present,
    storage_confirmed: v.storage_confirmed,
    status: v.intent === "publish" ? "published" : "draft",
  };
}

export type ParsedProductForm =
  | { ok: true; data: ProductInput; row: ProductRow }
  | { ok: false; state: ActionState };

export function parseProductForm(formData: FormData, t: Dictionary): ParsedProductForm {
  const parsed = productInputSchema(t).safeParse(formToObject(formData));
  if (!parsed.success) {
    return { ok: false, state: { ok: false, fieldErrors: fieldErrors(parsed.error), error: t.errors.VALIDATION } };
  }
  const v = parsed.data;

  const pickupFrom = fromDateTimeLocal(v.pickup_from);
  const pickupUntil = fromDateTimeLocal(v.pickup_until);
  if (!pickupFrom) {
    return { ok: false, state: { ok: false, fieldErrors: { pickup_from: t.validation.date }, error: t.errors.VALIDATION } };
  }
  if (!pickupUntil) {
    return { ok: false, state: { ok: false, fieldErrors: { pickup_until: t.validation.date }, error: t.errors.VALIDATION } };
  }
  if (new Date(pickupUntil) <= new Date(pickupFrom)) {
    return { ok: false, state: { ok: false, fieldErrors: { pickup_until: t.validation.pickupOrder }, error: t.errors.VALIDATION } };
  }
  if (["pcs", "box", "pack"].includes(v.unit) && !Number.isInteger(v.quantity)) {
    return { ok: false, state: { ok: false, fieldErrors: { quantity: t.errors.QUANTITY_INVALID }, error: t.errors.VALIDATION } };
  }

  return { ok: true, data: v, row: buildProductRow(v, pickupFrom, pickupUntil) };
}
