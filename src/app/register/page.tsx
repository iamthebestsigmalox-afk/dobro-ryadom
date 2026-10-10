import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { dashboardPath, getSessionUser } from "@/lib/auth";
import { getI18n } from "@/lib/i18n/server";
import { AuthShell } from "@/components/layout/auth-shell";
import { RegisterForm } from "./register-form";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.auth.registerTitle };
}

export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ role?: string }> }) {
  const { role } = await searchParams;
  const user = await getSessionUser();
  if (user) redirect(dashboardPath(user.profile.role));
  const { t } = await getI18n();
  const initialRole = role === "recipient" || role === "volunteer" ? role : "donor";
  return (
    <AuthShell title={t.auth.registerTitle} subtitle={t.auth.registerSubtitle} wide>
      <RegisterForm initialRole={initialRole} />
    </AuthShell>
  );
}
