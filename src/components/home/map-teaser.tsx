import Link from "next/link";
import { ArrowRight, MapPin } from "lucide-react";
import type { Dictionary } from "@/lib/i18n";
import { buttonClass } from "@/components/ui/button";
import { Reveal } from "@/components/ui/reveal";

// Декоративная схема карты (реальная карта — на странице /map)
const pins = [
  { x: 22, y: 38 },
  { x: 41, y: 22 },
  { x: 56, y: 52 },
  { x: 70, y: 30 },
  { x: 33, y: 66 },
  { x: 78, y: 64 },
];

export function MapTeaser({ t }: { t: Dictionary }) {
  return (
    <section className="container-page py-20 sm:py-24">
      <Reveal>
        <div className="grid items-center gap-10 overflow-hidden rounded-[2rem] border border-line bg-surface p-6 shadow-card sm:p-10 lg:grid-cols-2">
          <div>
            <span className="grid size-12 place-items-center rounded-2xl bg-accent-soft text-accent-text">
              <MapPin className="size-6" aria-hidden />
            </span>
            <h2 className="mt-5 text-3xl font-extrabold text-fg sm:text-4xl">{t.home.map.title}</h2>
            <p className="mt-3 max-w-md text-base leading-relaxed text-muted">{t.home.map.text}</p>
            <Link href="/map" className={`${buttonClass("primary", "lg")} mt-7`}>
              {t.home.map.cta}
              <ArrowRight className="size-5" aria-hidden />
            </Link>
          </div>
          <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-gradient-to-br from-brand-50 to-sky-50 dark:from-navy-800 dark:to-navy-900" aria-hidden>
            <svg viewBox="0 0 100 75" className="absolute inset-0 size-full">
              <g stroke="currentColor" className="text-white dark:text-navy-700" strokeWidth="2.2" fill="none" strokeLinecap="round">
                <path d="M-5 20 C 20 25, 35 10, 60 18 S 90 30, 110 22" />
                <path d="M-5 50 C 15 45, 40 60, 65 48 S 95 40, 110 55" />
                <path d="M30 -5 C 28 20, 40 40, 35 80" />
                <path d="M72 -5 C 75 25, 62 45, 70 80" />
              </g>
              <g stroke="currentColor" className="text-brand-200 dark:text-navy-600" strokeWidth="0.6" fill="none">
                <path d="M-5 35 H 110 M -5 65 H 110 M 15 -5 V 80 M 50 -5 V 80 M 88 -5 V 80" strokeDasharray="1.5 1.5" />
              </g>
            </svg>
            {pins.map((p, i) => (
              <span
                key={i}
                className="absolute -translate-x-1/2 -translate-y-full animate-float"
                style={{ left: `${p.x}%`, top: `${p.y}%`, animationDelay: `${i * 0.4}s` }}
              >
                <span className="grid size-9 place-items-center rounded-full rounded-br-none bg-brand-500 text-white shadow-glow ring-4 ring-white dark:ring-navy-900 [transform:rotate(45deg)]">
                  <span className="size-2.5 rounded-full bg-white" />
                </span>
              </span>
            ))}
          </div>
        </div>
      </Reveal>
    </section>
  );
}
