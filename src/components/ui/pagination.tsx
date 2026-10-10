import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { fmt, type Dictionary } from "@/lib/i18n";
import { cn } from "@/lib/cn";

// Пагинация ссылками: сохраняет текущие параметры фильтров
export function Pagination({
  page,
  pages,
  basePath,
  params,
  t,
}: {
  page: number;
  pages: number;
  basePath: string;
  params: Record<string, string | undefined>;
  t: Dictionary;
}) {
  if (pages <= 1) return null;

  const href = (p: number) => {
    const sp = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v && k !== "page") sp.set(k, v);
    });
    if (p > 1) sp.set("page", String(p));
    const qs = sp.toString();
    return qs ? `${basePath}?${qs}` : basePath;
  };

  const numbers = Array.from({ length: pages }, (_, i) => i + 1).filter(
    (n) => n === 1 || n === pages || Math.abs(n - page) <= 1,
  );

  const item = "grid h-10 min-w-10 place-items-center rounded-xl px-3 text-sm font-semibold transition";

  return (
    <nav aria-label={fmt(t.common.page, { page, pages })} className="flex flex-wrap items-center justify-center gap-1.5">
      {page > 1 ? (
        <Link href={href(page - 1)} className={cn(item, "text-muted hover:bg-surface-2")} aria-label={t.common.prevPage}>
          <ChevronLeft className="size-4" />
        </Link>
      ) : null}
      {numbers.map((n, i) => (
        <span key={n} className="flex items-center gap-1.5">
          {i > 0 && n - numbers[i - 1] > 1 ? <span className="px-1 text-subtle">…</span> : null}
          <Link
            href={href(n)}
            aria-current={n === page ? "page" : undefined}
            className={cn(item, n === page ? "bg-navy-900 text-white dark:bg-brand-500 dark:text-navy-950" : "text-muted hover:bg-surface-2")}
          >
            {n}
          </Link>
        </span>
      ))}
      {page < pages ? (
        <Link href={href(page + 1)} className={cn(item, "text-muted hover:bg-surface-2")} aria-label={t.common.nextPage}>
          <ChevronRight className="size-4" />
        </Link>
      ) : null}
    </nav>
  );
}
