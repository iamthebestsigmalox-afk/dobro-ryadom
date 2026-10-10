// Справочные константы платформы

export const LOCALES = ["ru", "uz"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "ru";
export const LOCALE_COOKIE = "locale";

export const TIMEZONE = "Asia/Tashkent";

// Города Узбекистана: slug хранится в БД, название локализуется
export const CITIES = [
  { slug: "tashkent", ru: "Ташкент", uz: "Toshkent", lat: 41.2995, lng: 69.2401 },
  { slug: "samarkand", ru: "Самарканд", uz: "Samarqand", lat: 39.6542, lng: 66.9597 },
  { slug: "bukhara", ru: "Бухара", uz: "Buxoro", lat: 39.7681, lng: 64.4556 },
  { slug: "andijan", ru: "Андижан", uz: "Andijon", lat: 40.7821, lng: 72.3442 },
  { slug: "namangan", ru: "Наманган", uz: "Namangan", lat: 40.9983, lng: 71.6726 },
  { slug: "fergana", ru: "Фергана", uz: "Farg‘ona", lat: 40.3864, lng: 71.7864 },
  { slug: "kokand", ru: "Коканд", uz: "Qo‘qon", lat: 40.5286, lng: 70.9425 },
  { slug: "nukus", ru: "Нукус", uz: "Nukus", lat: 42.4531, lng: 59.6103 },
  { slug: "karshi", ru: "Карши", uz: "Qarshi", lat: 38.8606, lng: 65.7891 },
  { slug: "navoi", ru: "Навои", uz: "Navoiy", lat: 40.1039, lng: 65.3739 },
  { slug: "jizzakh", ru: "Джизак", uz: "Jizzax", lat: 40.1158, lng: 67.8422 },
  { slug: "urgench", ru: "Ургенч", uz: "Urganch", lat: 41.5506, lng: 60.6317 },
  { slug: "termez", ru: "Термез", uz: "Termiz", lat: 37.2242, lng: 67.2783 },
  { slug: "gulistan", ru: "Гулистан", uz: "Guliston", lat: 40.4897, lng: 68.7842 },
  { slug: "chirchik", ru: "Чирчик", uz: "Chirchiq", lat: 41.4689, lng: 69.5822 },
] as const;

export type CitySlug = (typeof CITIES)[number]["slug"];
export const CITY_SLUGS = CITIES.map((c) => c.slug) as [CitySlug, ...CitySlug[]];

export function cityName(slug: string | null | undefined, locale: Locale): string {
  if (!slug) return "";
  const city = CITIES.find((c) => c.slug === slug);
  return city ? city[locale] : slug;
}

export function cityCenter(slug: string | null | undefined) {
  const city = CITIES.find((c) => c.slug === slug) ?? CITIES[0];
  return { lat: city.lat, lng: city.lng };
}

export const UNITS = ["kg", "pcs", "l", "box", "pack"] as const;
export type Unit = (typeof UNITS)[number];

export const STORAGE_TYPES = ["ambient", "chilled", "frozen"] as const;
export type StorageType = (typeof STORAGE_TYPES)[number];

export const DONOR_TYPES = ["supermarket", "grocery", "cafe", "restaurant", "bakery", "producer", "other_donor"] as const;
export const RECIPIENT_TYPES = ["charity", "food_bank", "social_center", "shelter", "other_recipient"] as const;

export const COMPLAINT_REASONS = [
  "expired",
  "damaged_packaging",
  "storage_violation",
  "wrong_info",
  "no_show",
  "fraud",
  "other",
] as const;

// Температурные требования (дублируют правила триггера validate_product)
export const TEMP_RULES = {
  chilled: { min: -1, max: 8, recommendedMin: 2, recommendedMax: 6 },
  frozen: { maxAllowed: -18 },
} as const;

export const PAGE_SIZE = 12;
export const MAX_PHOTOS = 5;
export const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
export const PHOTO_BUCKET = "product-photos";
