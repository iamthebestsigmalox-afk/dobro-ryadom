import Link from "next/link";
import { ArrowRight, Clock } from "lucide-react";
import { getI18n } from "@/lib/i18n/server";
import { getCategories, getCategoryCounts, getPublicStats, getSuccessStories, getUrgentProducts } from "@/lib/data/catalog";
import { ProductCard } from "@/components/catalog/product-card";
import { EmptyState } from "@/components/ui/empty-state";
import { Reveal } from "@/components/ui/reveal";
import { Hero } from "@/components/home/hero";
import { StatsBand } from "@/components/home/stats-band";
import { HowItWorks } from "@/components/home/how-it-works";
import { CategoriesGrid } from "@/components/home/categories-grid";
import { Stories } from "@/components/home/stories";
import { Partners } from "@/components/home/partners";
import { MapTeaser } from "@/components/home/map-teaser";
import { ContactForm } from "@/components/home/contact-form";
import { SectionHeading } from "@/components/home/section-heading";

export default async function HomePage() {
  const { t, locale } = await getI18n();
  const [stats, categories, counts, urgent, stories] = await Promise.all([
    getPublicStats(),
    getCategories(),
    getCategoryCounts(),
    getUrgentProducts(6),
    getSuccessStories(6),
  ]);

  return (
    <>
      <Hero t={t} locale={locale} stats={stats} categories={categories} />
      <StatsBand t={t} locale={locale} stats={stats} />

      <section className="container-page py-20 sm:py-24">
        <SectionHeading
          title={t.home.urgent.title}
          subtitle={t.home.urgent.subtitle}
          action={
            <Link href="/catalog" className="inline-flex items-center gap-2 text-sm font-semibold text-accent-text hover:underline">
              {t.home.urgent.all}
              <ArrowRight className="size-4" aria-hidden />
            </Link>
          }
        />
        {urgent.length === 0 ? (
          <EmptyState icon={<Clock className="size-6" />} title={t.home.urgent.empty} />
        ) : (
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {urgent.map((p, i) => (
              <li key={p.id}>
                <Reveal delay={(i % 3) * 80} className="h-full">
                  <ProductCard product={p} t={t} locale={locale} />
                </Reveal>
              </li>
            ))}
          </ul>
        )}
      </section>

      <HowItWorks t={t} />
      <CategoriesGrid t={t} locale={locale} categories={categories} counts={counts} />
      <Stories t={t} locale={locale} stories={stories} />
      <Partners t={t} />
      <MapTeaser t={t} />

      <section id="contact" className="container-page scroll-mt-24 pb-24">
        <Reveal>
          <div className="grid gap-10 rounded-[2rem] border border-line bg-gradient-to-br from-brand-50 via-surface to-surface p-6 shadow-card sm:p-10 lg:grid-cols-[1fr_1.3fr] dark:from-brand-500/10">
            <div>
              <h2 className="text-3xl font-extrabold text-fg sm:text-4xl">{t.home.contact.title}</h2>
              <p className="mt-4 text-base leading-relaxed text-muted">{t.home.contact.subtitle}</p>
            </div>
            <ContactForm />
          </div>
        </Reveal>
      </section>
    </>
  );
}
