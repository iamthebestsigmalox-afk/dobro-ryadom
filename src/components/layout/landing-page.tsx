import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  Building2,
  CircleCheck,
  CircleX,
  Clock,
  HeartHandshake,
  History,
  Info,
  Map as MapIcon,
  Recycle,
  ShieldCheck,
  Sparkles,
  Thermometer,
  Truck,
  Users,
} from "lucide-react";
import type { FeatureIcon, LandingContent } from "@/content/types";
import { buttonClass } from "@/components/ui/button";
import { Reveal } from "@/components/ui/reveal";

const ICONS: Record<FeatureIcon, typeof Recycle> = {
  recycle: Recycle,
  clock: Clock,
  history: History,
  shield: ShieldCheck,
  truck: Truck,
  heart: HeartHandshake,
  users: Users,
  map: MapIcon,
  thermometer: Thermometer,
  check: CircleCheck,
  building: Building2,
  sparkles: Sparkles,
};

export function LandingPage({ c }: { c: LandingContent }) {
  return (
    <>
      <section className="relative overflow-hidden border-b border-line bg-bg-subtle">
        <div className="bg-grid pointer-events-none absolute inset-0 [mask-image:radial-gradient(ellipse_at_top_left,black_20%,transparent_70%)]" aria-hidden />
        <div className="container-page relative grid items-center gap-10 py-14 lg:grid-cols-2 lg:py-20">
          <div className="animate-fade-up">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-accent-text">{c.eyebrow}</p>
            <h1 className="mt-4 text-4xl font-extrabold leading-tight text-fg sm:text-5xl">{c.title}</h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-muted">{c.lead}</p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link href={c.cta.href} className={buttonClass("primary", "lg")}>
                {c.cta.label}
                <ArrowRight className="size-5" aria-hidden />
              </Link>
              {c.secondary ? (
                <Link href={c.secondary.href} className={buttonClass("secondary", "lg")}>
                  {c.secondary.label}
                </Link>
              ) : null}
            </div>
          </div>
          <div className="relative aspect-[4/3] overflow-hidden rounded-[2rem] shadow-lift">
            <Image src={c.image} alt="" fill preload sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />
          </div>
        </div>
      </section>

      <section className="container-page py-20">
        <h2 className="mb-10 text-3xl font-extrabold text-fg">{c.featuresTitle}</h2>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {c.features.map((f, i) => {
            const Icon = ICONS[f.icon];
            return (
              <Reveal key={f.title} delay={i * 80} className="h-full">
                <div className="h-full rounded-2xl border border-line bg-surface p-6 shadow-soft">
                  <span className="grid size-12 place-items-center rounded-2xl bg-accent-soft text-accent-text">
                    <Icon className="size-6" aria-hidden />
                  </span>
                  <h3 className="mt-5 text-lg font-bold text-fg">{f.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted">{f.text}</p>
                </div>
              </Reveal>
            );
          })}
        </div>
      </section>

      <section className="bg-bg-subtle py-20">
        <div className="container-page">
          <h2 className="mb-10 text-3xl font-extrabold text-fg">{c.stepsTitle}</h2>
          <ol className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">
            {c.steps.map((s, i) => (
              <li key={s.title}>
                <Reveal delay={i * 80} className="h-full">
                  <div className="h-full rounded-2xl border border-line bg-surface p-6 shadow-soft">
                    <span className="grid size-10 place-items-center rounded-xl bg-navy-900 font-display text-lg font-extrabold text-white dark:bg-brand-500 dark:text-navy-950">
                      {i + 1}
                    </span>
                    <h3 className="mt-4 font-bold text-fg">{s.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-muted">{s.text}</p>
                  </div>
                </Reveal>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="container-page py-20">
        <div className={`grid gap-6 ${c.lists.length > 1 ? "lg:grid-cols-2" : ""}`}>
          {c.lists.map((list) => {
            const Icon = list.tone === "ok" ? CircleCheck : list.tone === "no" ? CircleX : Info;
            const color = list.tone === "ok" ? "text-brand-500" : list.tone === "no" ? "text-red-500" : "text-sky-500";
            return (
              <Reveal key={list.title}>
                <div className="rounded-2xl border border-line bg-surface p-6 shadow-soft sm:p-8">
                  <h2 className="text-xl font-bold text-fg">{list.title}</h2>
                  <ul className="mt-5 space-y-3">
                    {list.items.map((item) => (
                      <li key={item} className="flex gap-3 text-sm leading-relaxed text-fg">
                        <Icon className={`mt-0.5 size-5 shrink-0 ${color}`} aria-hidden />
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              </Reveal>
            );
          })}
        </div>
        {c.note ? <p className="mt-6 max-w-3xl text-sm leading-relaxed text-subtle">{c.note}</p> : null}
      </section>

      <section className="container-page pb-24">
        <Reveal>
          <div className="relative overflow-hidden rounded-[2rem] bg-navy-900 px-6 py-12 text-white shadow-lift sm:px-12 dark:bg-navy-800/60 dark:ring-1 dark:ring-line">
            <div className="pointer-events-none absolute -right-16 -top-20 size-72 rounded-full bg-brand-500/30 blur-3xl" aria-hidden />
            <div className="relative flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
              <div>
                <h2 className="text-2xl font-extrabold sm:text-3xl">{c.band.title}</h2>
                <p className="mt-2 text-navy-200">{c.band.text}</p>
              </div>
              <Link href={c.band.href} className={buttonClass("primary", "lg", "shrink-0")}>
                {c.band.cta}
                <ArrowRight className="size-5" aria-hidden />
              </Link>
            </div>
          </div>
        </Reveal>
      </section>
    </>
  );
}
