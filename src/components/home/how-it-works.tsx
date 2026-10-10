import { HandHeart, ShieldCheck, Store, Truck } from "lucide-react";
import type { Dictionary } from "@/lib/i18n";
import { Reveal } from "@/components/ui/reveal";
import { SectionHeading } from "./section-heading";

const icons = [Store, ShieldCheck, HandHeart, Truck];

export function HowItWorks({ t }: { t: Dictionary }) {
  return (
    <section className="container-page py-20 sm:py-24" id="how">
      <SectionHeading title={t.home.how.title} subtitle={t.home.how.subtitle} align="center" />
      <ol className="relative grid gap-5 md:grid-cols-2 lg:grid-cols-4">
        <div className="pointer-events-none absolute left-[12%] right-[12%] top-[2.6rem] hidden border-t-2 border-dashed border-line-strong lg:block" aria-hidden />
        {t.home.how.steps.map((step, i) => {
          const Icon = icons[i];
          return (
            <li key={step.title}>
              <Reveal delay={i * 90} className="h-full">
                <div className="relative h-full rounded-2xl border border-line bg-surface p-6 shadow-soft transition hover:-translate-y-1 hover:shadow-card">
                  <div className="flex items-center justify-between">
                    <span className="grid size-14 place-items-center rounded-2xl bg-gradient-to-br from-brand-400 to-brand-600 text-white shadow-glow">
                      <Icon className="size-6" aria-hidden />
                    </span>
                    <span className="font-display text-5xl font-extrabold text-surface-2 dark:text-navy-800">{String(i + 1).padStart(2, "0")}</span>
                  </div>
                  <h3 className="mt-6 text-lg font-bold text-fg">{step.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted">{step.text}</p>
                </div>
              </Reveal>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
