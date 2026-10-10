import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { Dictionary } from "@/lib/i18n";
import { Reveal } from "@/components/ui/reveal";
import { SectionHeading } from "./section-heading";

export function Partners({ t }: { t: Dictionary }) {
  const cards = [
    {
      ...t.home.partners.stores,
      href: "/register?role=donor",
      more: "/for-stores",
      img: "https://images.unsplash.com/photo-1542838132-92c53300491e?w=900&q=75&auto=format&fit=crop",
    },
    {
      ...t.home.partners.orgs,
      href: "/register?role=recipient",
      more: "/organizations",
      img: "https://images.unsplash.com/photo-1608686207856-001b95cf60ca?w=900&q=75&auto=format&fit=crop",
    },
    {
      ...t.home.partners.volunteers,
      href: "/register?role=volunteer",
      more: "/volunteers",
      img: "https://images.unsplash.com/photo-1593113646773-028c64a8f1b8?w=900&q=75&auto=format&fit=crop",
    },
  ];

  return (
    <section className="bg-bg-subtle py-20 sm:py-24">
      <div className="container-page">
        <SectionHeading title={t.home.partners.title} subtitle={t.home.partners.subtitle} align="center" />
        <div className="grid gap-5 lg:grid-cols-3">
          {cards.map((c, i) => (
            <Reveal key={c.href} delay={i * 90} className="h-full">
              <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-soft transition hover:-translate-y-1 hover:shadow-lift">
                <div className="relative aspect-[16/9] overflow-hidden">
                  <Image src={c.img} alt="" fill sizes="(min-width: 1024px) 33vw, 100vw" className="object-cover transition duration-500 group-hover:scale-105" />
                  <div className="absolute inset-0 bg-gradient-to-t from-navy-950/50 to-transparent" />
                </div>
                <div className="flex flex-1 flex-col p-6">
                  <h3 className="text-xl font-bold text-fg">{c.title}</h3>
                  <p className="mt-2 flex-1 text-sm leading-relaxed text-muted">{c.text}</p>
                  <div className="mt-6 flex flex-wrap items-center gap-4">
                    <Link
                      href={c.href}
                      className="inline-flex items-center gap-2 rounded-xl bg-navy-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-600 dark:bg-white dark:text-navy-950 dark:hover:bg-brand-400"
                    >
                      {c.cta}
                      <ArrowRight className="size-4" aria-hidden />
                    </Link>
                    <Link href={c.more} className="text-sm font-semibold text-accent-text hover:underline">
                      {t.common.details}
                    </Link>
                  </div>
                </div>
              </article>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
