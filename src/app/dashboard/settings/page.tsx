import { requireUser } from "@/lib/auth";
import { getI18n } from "@/lib/i18n/server";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/dashboard/page-header";
import { PasswordForm } from "@/components/forms/password-form";
import { SettingsForm } from "./settings-form";

export default async function SettingsPage() {
  const user = await requireUser("/dashboard/settings");
  const { t } = await getI18n();
  return (
    <>
      <PageHeader title={t.settings.title} />
      <Card className="p-5 sm:p-6">
        <h2 className="mb-5 text-base font-bold text-fg">{t.settings.personal}</h2>
        <SettingsForm profile={user.profile} email={user.email} />
      </Card>
      <Card className="p-5 sm:p-6">
        <h2 className="mb-5 text-base font-bold text-fg">{t.settings.password}</h2>
        <div className="max-w-md">
          <PasswordForm />
        </div>
      </Card>
    </>
  );
}
