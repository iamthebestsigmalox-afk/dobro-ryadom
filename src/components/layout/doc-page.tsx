import type { DocContent } from "@/content/types";
import type { Locale } from "@/lib/constants";
import { formatDate } from "@/lib/format";

export function DocPage({ c, locale, updatedLabel }: { c: DocContent; locale: Locale; updatedLabel: string }) {
  return (
    <article className="container-page max-w-3xl py-12 sm:py-16">
      <h1 className="text-3xl font-extrabold text-fg sm:text-4xl">{c.title}</h1>
      <p className="mt-4 text-lg leading-relaxed text-muted">{c.lead}</p>
      <p className="mt-3 text-xs text-subtle">
        {updatedLabel}: {formatDate(c.updated, locale)}
      </p>
      <div className="mt-10 space-y-10">
        {c.sections.map((s) => (
          <section key={s.title}>
            <h2 className="text-xl font-bold text-fg">{s.title}</h2>
            {s.paragraphs?.map((p) => (
              <p key={p} className="mt-3 leading-relaxed text-muted">
                {p}
              </p>
            ))}
            {s.items ? (
              <ul className="mt-3 space-y-2">
                {s.items.map((item) => (
                  <li key={item} className="flex gap-3 leading-relaxed text-fg">
                    <span className="mt-2.5 size-1.5 shrink-0 rounded-full bg-brand-500" aria-hidden />
                    {item}
                  </li>
                ))}
              </ul>
            ) : null}
          </section>
        ))}
      </div>
    </article>
  );
}
