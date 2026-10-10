import Image from "next/image";
import Link from "next/link";
import type { Locale } from "@/lib/constants";
import { fmt, type Dictionary } from "@/lib/i18n";
import { photoUrl } from "@/lib/photos";
import type { Category } from "@/lib/types";
import { CategoryIcon } from "@/components/ui/category-icon";
import { Reveal } from "@/components/ui/reveal";
import { SectionHeading } from "./section-heading";

export function CategoriesGrid({
  t,
  locale,
  categories,
  counts,
}: {
  t: Dictionary;
  locale: Locale;
  categories: Category[];
  counts: Record<number, number>;
}) {
  return (
    <section className="bg-bg-subtle py-20 sm:py-24">
      <div className="container-page">
        <SectionHeading title={t.home.categories.title} subtitle={t.home.categories.subtitle} />
        <ul className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
          {categories.map((c, i) => {
            const count = counts[c.id] ?? 0;
            const img = photoUrl(c.image_url, 600);
            return (
              <li key={c.id}>
                <Reveal delay={(i % 4) * 60}>
                  <Link
                    href={`/catalog?category=${c.slug}`}
                    className="group relative block aspect-[4/3] overflow-hidden rounded-2xl bg-navy-900 shadow-soft transition hover:-translate-y-1 hover:shadow-lift"
                  >
                    {img ? (
                      <Image src={img} alt="" fill sizes="(min-width: 1024px) 25vw, 50vw" className="object-cover opacity-80 transition duration-500 group-hover:scale-105 group-hover:opacity-90" />
                    ) : null}
                    <div className="absolute inset-0 bg-gradient-to-t from-navy-950/90 via-navy-950/35 to-transparent" />
                    <div className="absolute inset-x-0 bottom-0 p-3.5 sm:p-4">
                      <span className="mb-2 grid size-9 place-items-center rounded-xl bg-white/15 text-white backdrop-blur">
                        <CategoryIcon name={c.icon} className="size-4.5" />
                      </span>
                      <p className="text-sm font-bold leading-tight text-white sm:text-base">{locale === "uz" ? c.name_uz : c.name_ru}</p>
                      <p className="mt-0.5 text-xs font-medium text-white/75">
                        {count > 0 ? fmt(t.home.categories.offers, { n: count }) : t.home.categories.none}
                      </p>
                    </div>
                  </Link>
                </Reveal>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
