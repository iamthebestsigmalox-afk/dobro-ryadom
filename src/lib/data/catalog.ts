import "server-only";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { PAGE_SIZE } from "@/lib/constants";
import { toTashkentDate } from "@/lib/format";
import { isTestCatalogEnabled, isTestProductId } from "@/lib/test-mode";
import { getTestCategories, getTestProduct } from "@/lib/data/test-catalog";
import type { Category, PublicStats } from "@/lib/types";

// Поля карточки продукта (для каталога, главной и карты)
export const PRODUCT_CARD_SELECT =
  "id, title, quantity, quantity_available, unit, expiry_date, expiry_kind, storage, temp_min, temp_max, city, pickup_from, pickup_until, photos, status, reviewed_at, is_demo, lat, lng, pickup_address, category:categories(id, slug, name_ru, name_uz, icon), organization:organizations(id, name, org_type, status)";

export type CatalogFilters = {
  q?: string;
  city?: string;
  category?: string;
  storage?: string;
  expires?: string;
  sort?: string;
  page?: number;
};

export const getCategories = cache(async (): Promise<Category[]> => {
  const supabase = await createClient();
  const { data } = await supabase.from("categories").select("*").eq("is_active", true).order("sort_order");
  const categories = data ?? [];
  if (!isTestCatalogEnabled()) return categories;

  // В тестовом режиме к реальным категориям добавляем те, что нужны локальным товарам.
  const merged = [...categories];
  for (const testCategory of getTestCategories()) {
    if (!merged.some((category) => category.slug === testCategory.slug)) {
      merged.push(testCategory as unknown as Category);
    }
  }
  return merged;
});

export const getPublicStats = cache(async (): Promise<PublicStats> => {
  const supabase = await createClient();
  const { data } = await supabase.rpc("public_stats");
  const s = (data ?? {}) as Partial<PublicStats>;
  return {
    transfers: Number(s.transfers ?? 0),
    saved_kg: Number(s.saved_kg ?? 0),
    active_offers: Number(s.active_offers ?? 0),
    donors: Number(s.donors ?? 0),
    recipients: Number(s.recipients ?? 0),
    volunteers: Number(s.volunteers ?? 0),
    has_demo: Boolean(s.has_demo),
  };
});

export async function getCategoryCounts(): Promise<Record<number, number>> {
  const supabase = await createClient();
  const { data } = await supabase.rpc("category_offer_counts");
  return Object.fromEntries((data ?? []).map((r) => [r.category_id, r.offers]));
}

export async function getUrgentProducts(limit = 6) {
  const supabase = await createClient();
  const soon = new Date(`${toTashkentDate()}T12:00:00+05:00`);
  soon.setDate(soon.getDate() + 3);
  const { data } = await supabase
    .from("products")
    .select(PRODUCT_CARD_SELECT)
    .eq("status", "published")
    .lte("expiry_date", toTashkentDate(soon))
    .order("expiry_date", { ascending: true })
    .order("pickup_until", { ascending: true })
    .limit(limit);
  return data ?? [];
}

// Очистка поисковой строки для фильтра PostgREST (запятые и скобки ломают синтаксис or/ilike)
function sanitizeQuery(q: string): string {
  return q.replace(/[%_,()*\\:"']/g, " ").replace(/\s+/g, " ").trim().slice(0, 80);
}

export async function searchProducts(filters: CatalogFilters) {
  return searchProductsFromDb(filters);
}

async function searchProductsFromDb(filters: CatalogFilters) {
  const supabase = await createClient();
  const categories = await getCategories();
  const page = Math.max(1, Math.min(500, filters.page ?? 1));

  let query = supabase.from("products").select(PRODUCT_CARD_SELECT, { count: "exact" }).eq("status", "published");

  const q = filters.q ? sanitizeQuery(filters.q) : "";
  if (q) query = query.or(`title.ilike.%${q}%,description.ilike.%${q}%`);
  if (filters.city) query = query.eq("city", filters.city);
  if (filters.category) {
    const category = categories.find((c) => c.slug === filters.category);
    if (category) query = query.eq("category_id", category.id);
  }
  if (filters.storage && ["ambient", "chilled", "frozen"].includes(filters.storage)) {
    query = query.eq("storage", filters.storage as "ambient" | "chilled" | "frozen");
  }
  const days = { today: 0, "1": 1, "3": 3, "7": 7 }[filters.expires ?? ""];
  if (days !== undefined) {
    const limit = new Date(`${toTashkentDate()}T12:00:00+05:00`);
    limit.setDate(limit.getDate() + days);
    query = query.lte("expiry_date", toTashkentDate(limit));
  }

  switch (filters.sort) {
    case "newest":
      query = query.order("published_at", { ascending: false });
      break;
    case "quantity":
      query = query.order("quantity_available", { ascending: false });
      break;
    default:
      query = query.order("expiry_date", { ascending: true }).order("pickup_until", { ascending: true });
  }

  const from = (page - 1) * PAGE_SIZE;
  const { data, count, error } = await query.range(from, from + PAGE_SIZE - 1);
  if (error) console.error("searchProducts", error.message);
  const total = count ?? 0;
  return { items: data ?? [], total, page, pages: Math.max(1, Math.ceil(total / PAGE_SIZE)) };
}

export type CatalogProduct = Awaited<ReturnType<typeof searchProducts>>["items"][number];

export async function getMapPoints(filters: { city?: string; category?: string }) {
  const supabase = await createClient();
  const categories = await getCategories();
  let query = supabase
    .from("products")
    .select(PRODUCT_CARD_SELECT)
    .eq("status", "published")
    .order("expiry_date", { ascending: true })
    .limit(300);
  if (filters.city) query = query.eq("city", filters.city);
  if (filters.category) {
    const category = categories.find((c) => c.slug === filters.category);
    if (category) query = query.eq("category_id", category.id);
  }
  const { data } = await query;
  return data ?? [];
}

export async function getSuccessStories(limit = 6) {
  const supabase = await createClient();
  const { data } = await supabase.rpc("success_stories", { p_limit: limit });
  return data ?? [];
}

export async function getProduct(id: string) {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  if (isTestCatalogEnabled() && isTestProductId(id)) {
    return getTestProduct(id) as unknown as Awaited<ReturnType<typeof getProductFromDb>>;
  }
  return getProductFromDb(id);
}

async function getProductFromDb(id: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("products")
    .select("*, category:categories(*), organization:organizations(id, name, org_type, status, city, address, working_hours, description, verified_at, is_demo, owner_id)")
    .eq("id", id)
    .maybeSingle();
  return data;
}
