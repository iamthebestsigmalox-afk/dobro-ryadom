import { PHOTO_BUCKET } from "@/lib/constants";
import { publicStorageUrl } from "@/lib/supabase/config";

// Путь в Storage или абсолютная https-ссылка (демо-данные, изображения категорий)
export function photoUrl(path: string | null | undefined, width = 800): string | null {
  if (!path) return null;
  if (path.startsWith("/")) return path; // файл из public/ (например /products/milk.svg)
  if (/^https:\/\/images\.unsplash\.com\//.test(path)) {
    const url = new URL(path);
    if (!url.search) {
      url.searchParams.set("w", String(width));
      url.searchParams.set("q", "75");
      url.searchParams.set("auto", "format");
      url.searchParams.set("fit", "crop");
    }
    return url.toString();
  }
  if (/^https?:\/\//.test(path)) return path;
  return publicStorageUrl(PHOTO_BUCKET, path);
}

// Локальный Supabase (127.0.0.1) недоступен оптимизатору изображений Next.js
export function isLocalImage(src: string): boolean {
  return src.startsWith("/") || /^https?:\/\/(127\.0\.0\.1|localhost|\[::1\])/.test(src);
}
