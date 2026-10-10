import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { dashboardPath, getSessionUser } from "@/lib/auth";
import { getI18n } from "@/lib/i18n/server";
import { AuthShell } from "@/components/layout/auth-shell";
import { Alert } from "@/components/ui/alert";
import { LoginForm } from "./login-form";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.auth.loginTitle };
}

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const { next, error } = await searchParams;
  const user = await getSessionUser();
  if (user) redirect(dashboardPath(user.profile.role));
  const { t } = await getI18n();
  return (
    <AuthShell title={t.auth.loginTitle} subtitle={t.auth.loginSubtitle}>
      {error ? (
        <Alert tone="warning" className="mb-6">
          {t.errors.GENERIC}
        </Alert>
      ) : null}
      <LoginForm next={next?.startsWith("/") && !next.startsWith("//") ? next : undefined} />
    </AuthShell>
  );
}
