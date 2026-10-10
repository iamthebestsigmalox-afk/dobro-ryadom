"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { STORAGE_TYPES } from "@/lib/constants";
import { errorText } from "@/lib/errors";
import { getI18n } from "@/lib/i18n/server";
import { createClient } from "@/lib/supabase/server";
import { checkbox, fieldErrors, formToObject } from "@/lib/validation";
import { CATEGORY_ICON_NAMES } from "@/components/ui/category-icon";
import type { ActionState } from "@/lib/types";

// Каждое действие повторно проверяет роль на сервере; RPC дополнительно проверяют is_admin() в БД
async function adminContext() {
  const { t } = await getI18n();
  const user = await getSessionUser();
  if (!user || user.profile.role !== "admin" || user.profile.is_blocked) return { t, ok: false as const };
  return { t, ok: true as const, supabase: await createClient() };
}

function done(t: Awaited<ReturnType<typeof getI18n>>["t"]): ActionState {
  revalidatePath("/admin", "layout");
  revalidatePath("/catalog");
  revalidatePath("/");
  return { ok: true, message: t.common.saved };
}

export async function adminSetOrgStatus(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const ctx = await adminContext();
  if (!ctx.ok) return { ok: false, error: ctx.t.errors.FORBIDDEN };
  const parsed = z
    .object({ id: z.uuid(), status: z.enum(["pending", "verified", "rejected", "suspended"]), reason: z.string().max(1000).optional() })
    .safeParse(formToObject(formData));
  if (!parsed.success) return { ok: false, error: ctx.t.errors.VALIDATION };
  const { error } = await ctx.supabase.rpc("admin_set_org_status", {
    p_org_id: parsed.data.id,
    p_status: parsed.data.status,
    p_reason: parsed.data.reason || undefined,
  });
  return error ? { ok: false, error: errorText(error, ctx.t) } : done(ctx.t);
}

export async function adminSetLimit(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const ctx = await adminContext();
  if (!ctx.ok) return { ok: false, error: ctx.t.errors.FORBIDDEN };
  const parsed = z.object({ id: z.uuid(), limit: z.coerce.number().int().min(0).max(100) }).safeParse(formToObject(formData));
  if (!parsed.success) return { ok: false, error: ctx.t.errors.LIMIT_INVALID };
  const { error } = await ctx.supabase.rpc("admin_set_reservation_limit", { p_org_id: parsed.data.id, p_limit: parsed.data.limit });
  return error ? { ok: false, error: errorText(error, ctx.t) } : done(ctx.t);
}

export async function adminModerateProduct(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const ctx = await adminContext();
  if (!ctx.ok) return { ok: false, error: ctx.t.errors.FORBIDDEN };
  const parsed = z
    .object({ id: z.uuid(), action: z.enum(["approve", "reject", "block", "unblock"]), reason: z.string().max(1000).optional() })
    .safeParse(formToObject(formData));
  if (!parsed.success) return { ok: false, error: ctx.t.errors.VALIDATION };
  const { error } = await ctx.supabase.rpc("admin_moderate_product", {
    p_product_id: parsed.data.id,
    p_action: parsed.data.action,
    p_reason: parsed.data.reason || undefined,
  });
  return error ? { ok: false, error: errorText(error, ctx.t) } : done(ctx.t);
}

export async function adminHandleComplaint(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const ctx = await adminContext();
  if (!ctx.ok) return { ok: false, error: ctx.t.errors.FORBIDDEN };
  const parsed = z
    .object({
      id: z.uuid(),
      status: z.enum(["in_review", "resolved", "dismissed"]),
      resolution: z.string().max(1000).optional(),
      block: checkbox,
    })
    .safeParse(formToObject(formData));
  if (!parsed.success) return { ok: false, error: ctx.t.errors.VALIDATION };
  const { error } = await ctx.supabase.rpc("admin_handle_complaint", {
    p_complaint_id: parsed.data.id,
    p_status: parsed.data.status,
    p_resolution: parsed.data.resolution || undefined,
    p_block_product: parsed.data.block,
  });
  return error ? { ok: false, error: errorText(error, ctx.t) } : done(ctx.t);
}

export async function adminSetUser(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const ctx = await adminContext();
  if (!ctx.ok) return { ok: false, error: ctx.t.errors.FORBIDDEN };
  const parsed = z
    .object({
      id: z.uuid(),
      verified: z.enum(["true", "false"]).optional(),
      blocked: z.enum(["true", "false"]).optional(),
      reason: z.string().max(1000).optional(),
    })
    .safeParse(formToObject(formData));
  if (!parsed.success) return { ok: false, error: ctx.t.errors.VALIDATION };
  const v = parsed.data;
  const { error } = await ctx.supabase.rpc("admin_set_user", {
    p_user_id: v.id,
    p_is_verified: v.verified === undefined ? undefined : v.verified === "true",
    p_is_blocked: v.blocked === undefined ? undefined : v.blocked === "true",
    p_reason: v.reason || undefined,
  });
  return error ? { ok: false, error: errorText(error, ctx.t) } : done(ctx.t);
}

export async function adminSaveCategory(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const ctx = await adminContext();
  if (!ctx.ok) return { ok: false, error: ctx.t.errors.FORBIDDEN };
  const t = ctx.t;
  const parsed = z
    .object({
      id: z.string().optional(),
      slug: z.string().regex(/^[a-z0-9-]{2,40}$/, t.validation.slug),
      name_ru: z.string().min(2, t.validation.min).max(80, t.validation.max),
      name_uz: z.string().min(2, t.validation.min).max(80, t.validation.max),
      icon: z.enum(CATEGORY_ICON_NAMES as [string, ...string[]]),
      image_url: z.union([z.literal(""), z.url({ protocol: /^https$/, error: t.validation.url }).max(500)]),
      default_storage: z.enum(STORAGE_TYPES),
      sort_order: z.coerce.number().int().min(0).max(10000),
      is_perishable: checkbox,
      requires_review: checkbox,
      is_active: checkbox,
    })
    .safeParse(formToObject(formData));
  if (!parsed.success) return { ok: false, fieldErrors: fieldErrors(parsed.error), error: t.errors.VALIDATION };
  const { id, image_url, ...rest } = parsed.data;
  const row = { ...rest, image_url: image_url || null };
  const { error } = id
    ? await ctx.supabase.from("categories").update(row).eq("id", Number(id))
    : await ctx.supabase.from("categories").insert(row);
  if (error) return { ok: false, error: error.code === "23505" ? t.errors.SLUG_TAKEN : errorText(error, t) };
  return done(t);
}

export async function adminDeleteCategory(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const ctx = await adminContext();
  if (!ctx.ok) return { ok: false, error: ctx.t.errors.FORBIDDEN };
  const id = Number(formData.get("id"));
  if (!Number.isInteger(id)) return { ok: false, error: ctx.t.errors.VALIDATION };
  const { error } = await ctx.supabase.from("categories").delete().eq("id", id);
  if (error) return { ok: false, error: error.code === "23503" ? ctx.t.errors.CATEGORY_IN_USE : errorText(error, ctx.t) };
  return done(ctx.t);
}

export async function adminMarkRequest(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const ctx = await adminContext();
  if (!ctx.ok) return { ok: false, error: ctx.t.errors.FORBIDDEN };
  const id = String(formData.get("id") ?? "");
  if (!z.uuid().safeParse(id).success) return { ok: false, error: ctx.t.errors.VALIDATION };
  const { error } = await ctx.supabase.from("contact_requests").update({ status: "processed" }).eq("id", id);
  return error ? { ok: false, error: errorText(error, ctx.t) } : done(ctx.t);
}
