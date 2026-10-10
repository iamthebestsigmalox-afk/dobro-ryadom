import Image from "next/image";
import Link from "next/link";
import { ArrowRight, CircleCheck, HandHeart, Leaf, Sparkles } from "lucide-react";
import type { Locale } from "@/lib/constants";
import { formatNumber } from "@/lib/format";
import type { Dictionary } from "@/lib/i18n";
import type { Category, PublicStats } from "@/lib/types";
import { buttonClass } from "@/components/ui/button";
import { SearchBar } from "./search-bar";

const HERO_MAIN = "https://images.unsplash.com/photo-1593113598332-cd288d649433?w=1100&q=75&auto=format&fit=crop";
const HERO_SECOND = "https://images.unsplash.com/photo-1509440159596-0249088772ff?w=700&q=75&auto=format&fit=crop";

export function Hero({
  t,
  locale,
  stats,
  categories,
}: {
  t: Dictionary;
  locale: Locale;
  stats: PublicStats;
  categories: Category[];
}) {
  const [before, accent, after] = t.home.titleParts;
  return (
    <section className="relative overflow-hidden">
      <div className="bg-grid pointer-events-none absolute inset-0 [mask-image:radial-gradient(ellipse_at_top,black_30%,transparent_75%)]" aria-hidden />
      <div className="pointer-events-none absolute -right-40 -top-40 size-[38rem] rounded-full bg-brand-400/20 blur-3xl dark:bg-brand-500/10" aria-hidden />
      <div className="pointer-events-none absolute -left-32 top-64 size-80 rounded-full bg-sky-300/20 blur-3xl dark:bg-sky-500/5" aria-hidden />

      <div className="container-page relative grid items-center gap-12 pb-16 pt-10 sm:pt-14 lg:grid-cols-[1.08fr_1fr] lg:gap-10 lg:pb-24 lg:pt-20">
        <div className="animate-fade-up">
          <span className="inline-flex items-center gap-2 rounded-full border border-brand-200 bg-brand-50/80 px-3.5 py-1.5 text-xs font-semibold text-brand-700 backdrop-blur dark:border-brand-500/25 dark:bg-brand-500/10 dark:text-brand-300">
            <Sparkles className="size-3.5" aria-hidden />
            {t.home.badge}
          </span>
          <h1 className="mt-6 text-[2.35rem] font-extrabold leading-[1.06] text-fg [overflow-wrap:anywhere] sm:text-6xl sm:[overflow-wrap:normal] lg:text-[4.1rem]">
            {before}{" "}
            <span className="relative sm:whitespace-nowrap">
              <span className="bg-gradient-to-r from-brand-500 via-brand-600 to-emerald-500 bg-clip-text text-transparent dark:from-brand-300 dark:via-brand-400 dark:to-emerald-300">
                {accent}
              </span>
              <svg viewBox="0 0 300 14" className="absolute -bottom-2 left-0 hidden h-3 w-full text-brand-400/70 sm:block" preserveAspectRatio="none" aria-hidden>
                <path d="M2 9c60-6 120-8 180-5 40 2 80 5 116 1" stroke="currentColor" strokeWidth="4" fill="none" strokeLinecap="round" />
              </svg>
            </span>
            {after ? ` ${after}` : ""}
          </h1>
          <p className="mt-7 max-w-xl text-lg leading-relaxed text-muted">{t.home.subtitle}</p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link href="/catalog" className={buttonClass("primary", "lg")}>
              {t.home.findFood}
              <ArrowRight className="size-5" aria-hidden />
            </Link>
            <Link href="/for-stores" className={buttonClass("secondary", "lg")}>
              <HandHeart className="size-5 text-brand-600 dark:text-brand-400" aria-hidden />
              {t.home.giveFood}
            </Link>
          </div>
          <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2.5 text-sm font-medium text-muted">
            {[t.home.trust.verified, t.home.trust.safety, t.home.trust.free].map((item) => (
              <li key={item} className="flex items-center gap-2">
                <CircleCheck className="size-4.5 text-brand-500" aria-hidden />
                {item}
              </li>
            ))}
          </ul>
        </div>

        <div className="relative mx-auto h-[400px] w-full max-w-xl animate-fade-in sm:h-[500px]" aria-hidden>
          <div className="absolute right-0 top-0 h-[80%] w-[80%] overflow-hidden rounded-[2rem] shadow-lift">
            <Image src={HERO_MAIN} alt="" fill preload sizes="(min-width: 1024px) 40vw, 80vw" className="object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-navy-950/40 via-transparent to-transparent" />
          </div>
          <div className="absolute bottom-0 left-0 h-[46%] w-[50%] overflow-hidden rounded-[1.75rem] shadow-lift ring-8 ring-bg">
            <Image src={HERO_SECOND} alt="" fill sizes="(min-width: 1024px) 22vw, 45vw" className="object-cover" />
          </div>
          <div className="absolute left-2 top-10 animate-float rounded-2xl border border-line bg-surface/95 p-4 shadow-lift backdrop-blur sm:left-0">
            <div className="flex items-center gap-3">
              <span className="grid size-11 place-items-center rounded-xl bg-brand-500 text-white">
                <Leaf className="size-5" />
              </span>
              <div>
                <p className="font-display text-2xl font-extrabold leading-none text-fg">{formatNumber(stats.saved_kg, locale)}</p>
                <p className="mt-1 text-xs font-medium text-muted">{t.home.heroCardSaved}</p>
              </div>
            </div>
          </div>
          <div className="absolute bottom-10 right-2 animate-float rounded-2xl border border-line bg-surface/95 px-4 py-3 shadow-lift backdrop-blur [animation-delay:1.5s] sm:right-4">
            <div className="flex items-center gap-2.5">
              <span className="relative flex size-2.5">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-brand-400 opacity-75" />
                <span className="relative inline-flex size-2.5 rounded-full bg-brand-500" />
              </span>
              <p className="text-sm font-semibold text-fg">
                {formatNumber(stats.active_offers, locale)} <span className="font-medium text-muted">{t.home.heroCardOffers}</span>
              </p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-2">
          <SearchBar t={t} locale={locale} categories={categories} />
        </div>
      </div>
    </section>
  );
}
