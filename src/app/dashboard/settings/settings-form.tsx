"use client";

import { BadgeCheck, Phone, Save, User } from "lucide-react";
import { updateProfile } from "@/actions/profile";
import { CITIES } from "@/lib/constants";
import { useI18n } from "@/lib/i18n/client";
import { type Profile } from "@/lib/types";
import { Field, Input, Select } from "@/components/ui/field";
import { FormMessage } from "@/components/ui/form-message";
import { SubmitButton } from "@/components/ui/submit-button";
import { Pending, useActionForm } from "@/components/ui/action-form";
import { SettingsSection } from "@/components/dashboard/settings-section";

export function SettingsForm({ profile, email }: { profile: Profile; email: string }) {
  const { t, locale } = useI18n();
  const { state, action, onSubmit, pending } = useActionForm(updateProfile);
  const fe = state.fieldErrors ?? {};

  return (
    <form action={action} onSubmit={onSubmit} className="space-y-6" noValidate>
      <Pending value={pending}>
        <SettingsSection icon={User} title={t.settings.account} description={t.settings.accountHint}>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t.settings.email} htmlFor="s-email">
              <Input id="s-email" value={email} disabled readOnly />
            </Field>
            <Field label={t.settings.role} htmlFor="s-role">
              <Input id="s-role" value={t.roles[profile.role]} disabled readOnly />
            </Field>
          </div>
        </SettingsSection>

        <SettingsSection icon={BadgeCheck} title={t.settings.personal} description={t.settings.personalHint}>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t.auth.fullName} htmlFor="s-name" required error={fe.full_name}>
              <Input id="s-name" name="full_name" defaultValue={profile.full_name} maxLength={120} autoComplete="name" required aria-invalid={!!fe.full_name} />
            </Field>
            <Field label={t.settings.city} htmlFor="s-city">
              <Select id="s-city" name="city" defaultValue={profile.city ?? ""}>
                <option value="">—</option>
                {CITIES.map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c[locale]}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label={t.settings.language} htmlFor="s-locale">
              <Select id="s-locale" name="locale" defaultValue={profile.locale}>
                <option value="ru">Русский</option>
                <option value="uz">O‘zbekcha</option>
              </Select>
            </Field>
          </div>
        </SettingsSection>

        <SettingsSection icon={Phone} title={t.settings.contact} description={t.settings.contactHint}>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t.auth.phone} htmlFor="s-phone" error={fe.phone}>
              <Input
                id="s-phone"
                name="phone"
                type="tel"
                defaultValue={profile.phone ?? ""}
                placeholder={t.auth.phonePlaceholder}
                autoComplete="tel"
                aria-invalid={!!fe.phone}
              />
            </Field>
          </div>
        </SettingsSection>

        <div className="rounded-2xl border border-line bg-surface p-4 shadow-soft sm:flex sm:items-center sm:justify-between sm:gap-4">
          <div className="min-w-0 flex-1">
            <FormMessage state={state} />
          </div>
          <SubmitButton className="mt-3 w-full sm:mt-0 sm:w-auto" pendingLabel={t.common.saving}>
            <Save className="size-4" aria-hidden />
            {t.common.save}
          </SubmitButton>
        </div>
      </Pending>
    </form>
  );
}
