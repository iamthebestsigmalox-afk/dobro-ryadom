import Link from "next/link";
import { SearchX } from "lucide-react";
import { getI18n } from "@/lib/i18n/server";
import { buttonClass } from "@/components/ui/button";

export default async function NotFound() {
  const { t } = await getI18n();
  return (
    <div className="container-page flex flex-1 flex-col items-center justify-center py-24 text-center">
      <span className="grid size-16 place-items-center rounded-2xl bg-accent-soft text-accent-text">
        <SearchX className="size-8" aria-hidden />
      </span>
      <h1 className="mt-6 text-3xl font-extrabold text-fg">{t.notFound.title}</h1>
      <p className="mt-3 max-w-md text-muted">{t.notFound.text}</p>
      <div className="mt-8 flex gap-3">
        <Link href="/" className={buttonClass("primary", "md")}>
          {t.notFound.home}
        </Link>
        <Link href="/catalog" className={buttonClass("secondary", "md")}>
          {t.nav.catalog}
        </Link>
      </div>
    </div>
  );
}
