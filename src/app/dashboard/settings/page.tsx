import { ShieldCheck, Store } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { getI18n } from "@/lib/i18n/server";
import { localized } from "@/lib/content-i18n";
import { ButtonLink } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/status-badge";
import { PageHeader } from "@/components/dashboard/page-header";
import { SettingsSection } from "@/components/dashboard/settings-section";
import { PasswordForm } from "@/components/forms/password-form";
import { SettingsForm } from "./settings-form";

export default async function SettingsPage() {
  const user = await requireUser("/dashboard/settings");
  const { t, locale } = await getI18n();
  const role = user.profile.role;
  const isOrg = role === "donor" || role === "recipient";
  const orgHref = role === "recipient" ? "/dashboard/recipient/profile" : "/dashboard/store/profile";

  return (
    <div className="mx-auto w-full max-w-3xl">
      <PageHeader title={t.settings.title} subtitle={t.settings.subtitle} />

      <div className="space-y-6">
        <SettingsForm profile={user.profile} email={user.email} />

        <SettingsSection icon={ShieldCheck} title={t.settings.password} description={t.settings.securityHint}>
          <div className="max-w-xl">
            <PasswordForm />
          </div>
        </SettingsSection>

        {isOrg ? (
          <SettingsSection icon={Store} title={t.settings.orgTitle} description={t.settings.orgHint}>
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0 space-y-1.5">
                <p className="truncate font-semibold text-fg">
                  {user.org ? localized(user.org.name, locale) : t.settings.orgNotCreated}
                </p>
                {user.org ? (
                  <StatusBadge kind="org" status={user.org.status} t={t} />
                ) : (
                  <p className="text-sm text-muted">{t.settings.orgNotCreatedHint}</p>
                )}
              </div>
              <ButtonLink href={orgHref} variant="secondary" className="w-full sm:w-auto">
                <Store className="size-4" aria-hidden />
                {user.org ? t.settings.openOrg : t.settings.createOrg}
              </ButtonLink>
            </div>
          </SettingsSection>
        ) : null}
      </div>
    </div>
  );
}
