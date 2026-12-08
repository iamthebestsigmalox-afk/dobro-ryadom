// Тестовый режим каталога.
//
// Включается только переменной окружения DOBRO_TEST_CATALOG=1 (см. npm run dev:test).
// В обычном запуске и в production переменная не задана, поэтому код ниже не влияет
// на реальные объявления: каталог продолжает читать данные из Supabase.

export const TEST_CATALOG_ENV = "DOBRO_TEST_CATALOG";

// Фиксированный префикс ID тестовых товаров: по нему страница товара понимает,
// что перед ней демо-данные, и не предлагает бронирование/жалобу.
export const TEST_PRODUCT_ID_PREFIX = "11111111-1111-4111-8111-";

export function isTestCatalogEnabled(): boolean {
  // Дополнительная защита: на production-деплое Vercel тестовый каталог не включается,
  // даже если переменная случайно попадёт в окружение.
  if (process.env.VERCEL_ENV === "production") return false;
  return process.env[TEST_CATALOG_ENV] === "1";
}

export function isTestProductId(id: string): boolean {
  return id.startsWith(TEST_PRODUCT_ID_PREFIX);
}
