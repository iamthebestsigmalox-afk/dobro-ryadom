import type { Metadata } from "next";
import { getLanding } from "@/content/landing";
import { getI18n } from "@/lib/i18n/server";
import { LandingPage } from "@/components/layout/landing-page";

export async function generateMetadata(): Promise<Metadata> {
  const { locale } = await getI18n();
  const c = getLanding("organizations", locale);
  return { title: c.metaTitle, description: c.lead };
}

export default async function Page() {
  const { locale } = await getI18n();
  return <LandingPage c={getLanding("organizations", locale)} />;
}
