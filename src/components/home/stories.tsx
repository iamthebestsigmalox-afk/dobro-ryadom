import { ArrowRight, Quote } from "lucide-react";
import { cityName, type Locale } from "@/lib/constants";
import { formatDate, formatQuantity } from "@/lib/format";
import type { Dictionary } from "@/lib/i18n";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { Reveal } from "@/components/ui/reveal";
import { ProductImage } from "@/components/catalog/product-image";
import { SectionHeading } from "./section-heading";

type Story = {
  id: string;
  product_title: string;
  quantity: number;
  unit: string;
  donor_name: string;
  recipient_name: string;
  city: string;
  completed_at: string;
  note: string;
  photo: string;
  is_demo: boolean;
};

export function Stories({ t, locale, stories }: { t: Dictionary; locale: Locale; stories: Story[] }) {
  return (
    <section className="container-page py-20 sm:py-24">
      <SectionHeading title={t.home.stories.title} subtitle={t.home.stories.subtitle} />
      {stories.length === 0 ? (
        <EmptyState icon={<Quote className="size-6" />} title={t.home.stories.empty} />
      ) : (
        <ul className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {stories.map((s, i) => (
            <li key={s.id}>
              <Reveal delay={(i % 3) * 80} className="h-full">
                <figure className="flex h-full flex-col rounded-2xl border border-line bg-surface p-6 shadow-soft">
                  <div className="flex items-start justify-between gap-3">
                    <Quote className="size-8 text-brand-400" aria-hidden />
                    {s.is_demo ? (
                      <Badge tone="navy" title={t.common.demoHint}>
                        {t.common.demo}
                      </Badge>
                    ) : null}
                  </div>
                  <blockquote className="mt-4 flex-1 text-[0.95rem] leading-relaxed text-fg">«{s.note}»</blockquote>
                  <figcaption className="mt-6 flex items-center gap-3 border-t border-line pt-5">
                    <div className="relative size-12 shrink-0 overflow-hidden rounded-xl">
                      <ProductImage path={s.photo} alt="" sizes="48px" width={120} />
                    </div>
                    <div className="min-w-0 text-sm">
                      <p className="flex flex-wrap items-center gap-1 font-semibold text-fg">
                        <span className="truncate">{s.donor_name}</span>
                        <ArrowRight className="size-3.5 shrink-0 text-brand-500" aria-label={t.home.stories.to} />
                        <span className="truncate">{s.recipient_name}</span>
                      </p>
                      <p className="mt-0.5 truncate text-xs text-muted">
                        {s.product_title} · {formatQuantity(s.quantity, s.unit, locale, t)} · {cityName(s.city, locale)} · {formatDate(s.completed_at, locale)}
                      </p>
                    </div>
                  </figcaption>
                </figure>
              </Reveal>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
