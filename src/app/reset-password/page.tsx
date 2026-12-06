import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { getI18n } from "@/lib/i18n/server";
import { AuthShell } from "@/components/layout/auth-shell";
import { PasswordForm } from "@/components/forms/password-form";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.auth.resetTitle };
}

// Сюда попадают по ссылке из письма: /auth/callback уже создал сессию
export default async function ResetPasswordPage() {
  await requireUser("/reset-password");
  const { t } = await getI18n();
  return (
    <AuthShell title={t.auth.resetTitle}>
      <PasswordForm mode="reset" />
    </AuthShell>
  );
}
