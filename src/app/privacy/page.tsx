import type { Metadata } from "next";
import { getDoc } from "@/content/docs";
import { getI18n } from "@/lib/i18n/server";
import { DocPage } from "@/components/layout/doc-page";

export async function generateMetadata(): Promise<Metadata> {
  const { locale } = await getI18n();
  const c = getDoc("privacy", locale);
  return { title: c.title, description: c.lead };
}

export default async function Page() {
  const { t, locale } = await getI18n();
  return <DocPage c={getDoc("privacy", locale)} locale={locale} updatedLabel={t.common.updated} />;
}
