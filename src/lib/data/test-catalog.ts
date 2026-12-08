import "server-only";
import type { Database } from "@/lib/supabase/database.types";
import { TEST_PRODUCT_ID_PREFIX } from "@/lib/test-mode";
import seed from "./test-catalog.data.json";

// Локальный набор из 10 тестовых товаров.
//
// Источник — data.json и фотографии из public/test-catalog, подготовленные для
// проверки интерфейса. Модуль ничего не пишет в Supabase: он только формирует
// объекты той же формы, что отдаёт каталог, чтобы страницы рендерились штатными
// компонентами (ProductCard, Gallery и т.д.).

type CategoryRow = Database["public"]["Tables"]["categories"]["Row"];
type OrganizationRow = Database["public"]["Tables"]["organizations"]["Row"];
type ProductRow = Database["public"]["Tables"]["products"]["Row"];

type SeedItem = {
  slug: string;
  photoBase: string;
  title: string;
  quantity: number;
  unit: ProductRow["unit"];
  category: string;
  categoryName: string;
  expiryInDays: number;
  expiryKind: ProductRow["expiry_kind"];
  storage: ProductRow["storage"];
  tempMin?: number;
  tempMax?: number;
  description: string;
  allergens?: string;
};

export type TestCatalogProduct = ProductRow & {
  category: CategoryRow;
  organization: OrganizationRow;
  test_only: true;
};

export type TestCatalogFilters = {
  q?: string;
  city?: string;
  category?: string;
  storage?: string;
  expires?: string;
  sort?: string;
  page?: number;
};

const TZ = "Asia/Tashkent";
const PAGE_SIZE = 12;
const NOW = new Date().toISOString();

const TEST_ORG_ID = "22222222-2222-4222-8222-222222222222";
const TEST_ADMIN_ID = "33333333-3333-4333-8333-333333333333";

const TEST_CATEGORIES: CategoryRow[] = [
  {
    id: 1,
    slug: "bakery",
    name_ru: "Хлеб и выпечка",
    name_uz: "Non va pishiriqlar",
    icon: "croissant",
    image_url: null,
    is_perishable: false,
    requires_review: false,
    default_storage: "ambient",
    sort_order: 10,
    is_active: true,
    created_at: NOW,
  },
  {
    id: 2,
    slug: "vegetables",
    name_ru: "Овощи и зелень",
    name_uz: "Sabzavotlar va ko‘katlar",
    icon: "carrot",
    image_url: null,
    is_perishable: false,
    requires_review: false,
    default_storage: "ambient",
    sort_order: 20,
    is_active: true,
    created_at: NOW,
  },
  {
    id: 3,
    slug: "fruits",
    name_ru: "Фрукты и ягоды",
    name_uz: "Mevalar va rezavorlar",
    icon: "apple",
    image_url: null,
    is_perishable: false,
    requires_review: false,
    default_storage: "ambient",
    sort_order: 30,
    is_active: true,
    created_at: NOW,
  },
  {
    id: 4,
    slug: "dairy",
    name_ru: "Молочные продукты",
    name_uz: "Sut mahsulotlari",
    icon: "milk",
    image_url: null,
    is_perishable: true,
    requires_review: false,
    default_storage: "chilled",
    sort_order: 40,
    is_active: true,
    created_at: NOW,
  },
  {
    id: 5,
    slug: "grocery",
    name_ru: "Бакалея и крупы",
    name_uz: "Baqqollik va yormalar",
    icon: "wheat",
    image_url: null,
    is_perishable: false,
    requires_review: false,
    default_storage: "ambient",
    sort_order: 70,
    is_active: true,
    created_at: NOW,
  },
  {
    id: 6,
    slug: "eggs",
    name_ru: "Яйца",
    name_uz: "Tuxum",
    icon: "egg",
    image_url: null,
    is_perishable: false,
    requires_review: false,
    default_storage: "ambient",
    sort_order: 90,
    is_active: true,
    created_at: NOW,
  },
];

const TEST_ORG: OrganizationRow = {
  id: TEST_ORG_ID,
  owner_id: TEST_ADMIN_ID,
  name: "Тестовая организация «Добро рядом»",
  kind: "donor",
  org_type: "supermarket",
  status: "verified",
  status_reason: null,
  city: "tashkent",
  address: "ул. Навои, 1",
  lat: 41.3111,
  lng: 69.2797,
  working_hours: "Ежедневно, 09:00–20:00 (тестовый режим)",
  description: "Демонстрационная организация для проверки каталога. Данные не хранятся в Supabase.",
  reservation_limit: 10,
  verified_at: NOW,
  verified_by: null,
  is_demo: true,
  created_at: NOW,
  updated_at: NOW,
};

function tashkentToday(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(new Date());
}

function addDays(isoDate: string, days: number): string {
  const [year, month, day] = isoDate.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day + days, 12, 0, 0));
  return new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(date);
}

function categoryFor(slug: string): CategoryRow | null {
  return TEST_CATEGORIES.find((c) => c.slug === slug) ?? null;
}

function buildTestProducts(): TestCatalogProduct[] {
  const today = tashkentToday();
  const pickupFrom = new Date(Date.now() - 3_600_000).toISOString();

  return (seed as unknown as SeedItem[]).map((item, index) => {
    const category = categoryFor(item.category) ?? TEST_CATEGORIES[0];
    const expiryDate = addDays(today, item.expiryInDays);
    // Как в текущей логике проекта: окно выдачи заканчивается в конце дня expiry_date.
    const pickupUntil = new Date(`${expiryDate}T23:59:00+05:00`).toISOString();

    return {
      id: `${TEST_PRODUCT_ID_PREFIX}${String(index + 1).padStart(12, "0")}`,
      organization_id: TEST_ORG_ID,
      created_by: TEST_ADMIN_ID,
      category_id: category.id,
      title: item.title,
      description: item.description,
      quantity: item.quantity,
      quantity_available: item.quantity,
      unit: item.unit,
      weight_kg: item.unit === "kg" || item.unit === "l" ? item.quantity : null,
      boxes_count: null,
      production_date: addDays(today, Math.min(0, item.expiryInDays - 3)),
      expiry_date: expiryDate,
      expiry_kind: item.expiryKind,
      storage: item.storage,
      temp_min: item.tempMin ?? null,
      temp_max: item.tempMax ?? null,
      packaging_intact: true,
      labeling_present: true,
      storage_confirmed: true,
      allergens: item.allergens ?? null,
      city: TEST_ORG.city,
      pickup_address: TEST_ORG.address,
      lat: TEST_ORG.lat,
      lng: TEST_ORG.lng,
      pickup_from: pickupFrom,
      pickup_until: pickupUntil,
      pickup_notes: "Тестовый товар: выдача не проводится. Данные только для проверки каталога.",
      photos: [`/test-catalog/photos/${item.photoBase}.jpg`],
      status: "published",
      reviewed_at: null,
      reviewed_by: null,
      moderation_note: null,
      review_flags: [],
      published_at: NOW,
      created_at: NOW,
      updated_at: NOW,
      is_demo: true,
      category,
      organization: TEST_ORG,
      test_only: true,
    };
  });
}

export function getTestCategories(): CategoryRow[] {
  return TEST_CATEGORIES;
}

export function getTestProduct(id: string): TestCatalogProduct | null {
  return buildTestProducts().find((product) => product.id === id) ?? null;
}

export function searchTestProducts(filters: TestCatalogFilters) {
  const today = tashkentToday();
  let items = buildTestProducts();

  const q = filters.q?.trim().toLowerCase() ?? "";
  if (q) {
    items = items.filter(
      (product) =>
        product.title.toLowerCase().includes(q) || (product.description ?? "").toLowerCase().includes(q),
    );
  }
  if (filters.city) items = items.filter((product) => product.city === filters.city);
  if (filters.category) items = items.filter((product) => product.category?.slug === filters.category);
  if (filters.storage && ["ambient", "chilled", "frozen"].includes(filters.storage)) {
    items = items.filter((product) => product.storage === filters.storage);
  }

  const expiresInDays = { today: 0, "1": 1, "3": 3, "7": 7 }[filters.expires ?? ""];
  if (expiresInDays !== undefined) {
    const limit = addDays(today, expiresInDays);
    items = items.filter((product) => product.expiry_date <= limit);
  }

  switch (filters.sort) {
    case "newest":
      items = [...items].sort((a, b) => b.published_at!.localeCompare(a.published_at!));
      break;
    case "quantity":
      items = [...items].sort((a, b) => Number(b.quantity_available) - Number(a.quantity_available));
      break;
    default:
      items = [...items].sort(
        (a, b) => a.expiry_date.localeCompare(b.expiry_date) || a.pickup_until.localeCompare(b.pickup_until),
      );
  }

  const page = Math.max(1, Math.min(500, filters.page ?? 1));
  const total = items.length;
  const from = (page - 1) * PAGE_SIZE;

  return {
    items: items.slice(from, from + PAGE_SIZE),
    total,
    page,
    pages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
  };
}

export const TEST_CATALOG_SIZE = (seed as unknown as SeedItem[]).length;
