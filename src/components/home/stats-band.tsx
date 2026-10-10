import { Building2, HeartHandshake, Leaf, PackageCheck, Users } from "lucide-react";
import type { Locale } from "@/lib/constants";
import { formatNumber } from "@/lib/format";
import type { Dictionary } from "@/lib/i18n";
import type { PublicStats } from "@/lib/types";
import { Reveal } from "@/components/ui/reveal";

export function StatsBand({ t, locale, stats }: { t: Dictionary; locale: Locale; stats: PublicStats }) {
  const items = [
    { icon: Leaf, value: stats.saved_kg, label: t.home.stats.savedKg },
    { icon: PackageCheck, value: stats.transfers, label: t.home.stats.transfers },
    { icon: HeartHandshake, value: stats.active_offers, label: t.home.stats.activeOffers },
    { icon: Building2, value: stats.donors + stats.recipients, label: t.home.stats.partners },
    { icon: Users, value: stats.volunteers, label: t.home.stats.volunteers },
  ];
  return (
    <section className="container-page">
      <Reveal>
        <div className="relative overflow-hidden rounded-[2rem] bg-navy-900 px-6 py-12 text-white shadow-lift sm:px-10 lg:px-14 dark:bg-navy-800/60 dark:ring-1 dark:ring-line">
          <div className="pointer-events-none absolute -right-20 -top-24 size-80 rounded-full bg-brand-500/25 blur-3xl" aria-hidden />
          <div className="pointer-events-none absolute -bottom-32 left-10 size-72 rounded-full bg-sky-400/10 blur-3xl" aria-hidden />
          <div className="relative flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="text-2xl font-extrabold sm:text-3xl">{t.home.stats.title}</h2>
              <p className="mt-2 text-sm text-navy-200">{t.home.stats.subtitle}</p>
            </div>
          </div>
          <dl className="relative mt-10 grid grid-cols-2 gap-x-6 gap-y-8 md:grid-cols-3 lg:grid-cols-5">
            {items.map(({ icon: Icon, value, label }) => (
              <div key={label}>
                <Icon className="size-6 text-brand-300" aria-hidden />
                <dd className="mt-3 font-display text-3xl font-extrabold tracking-tight sm:text-4xl">{formatNumber(value, locale)}</dd>
                <dt className="mt-1 text-sm text-navy-200">{label}</dt>
              </div>
            ))}
          </dl>
          {stats.has_demo ? <p className="relative mt-8 text-xs text-navy-300">* {t.home.stats.demoNote}</p> : null}
        </div>
      </Reveal>
    </section>
  );
}
