"use client";

import { useState } from "react";
import { fmt } from "@/lib/i18n";
import { useI18n } from "@/lib/i18n/client";
import { cn } from "@/lib/cn";
import { ProductImage } from "./product-image";

export function Gallery({ photos, title }: { photos: string[]; title: string }) {
  const { t } = useI18n();
  const [active, setActive] = useState(0);
  return (
    <div className="space-y-3">
      <div className="relative aspect-[4/3] overflow-hidden rounded-3xl border border-line bg-surface-2 shadow-soft">
        <ProductImage path={photos[active]} alt={title} sizes="(min-width: 1024px) 55vw, 100vw" preload width={1400} />
      </div>
      {photos.length > 1 ? (
        <div className="flex gap-2 overflow-x-auto pb-1">
          {photos.map((p, i) => (
            <button
              key={p}
              type="button"
              onClick={() => setActive(i)}
              aria-label={fmt(t.product.photoOf, { n: i + 1, total: photos.length })}
              aria-pressed={i === active}
              className={cn(
                "relative size-20 shrink-0 overflow-hidden rounded-xl border-2 transition",
                i === active ? "border-brand-500" : "border-transparent opacity-70 hover:opacity-100",
              )}
            >
              <ProductImage path={p} alt="" sizes="80px" width={200} />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
