"use client";

import { updateProfile } from "@/actions/profile";
import { CITIES } from "@/lib/constants";
import { useI18n } from "@/lib/i18n/client";
import { type Profile } from "@/lib/types";
import { Field, Input, Select } from "@/components/ui/field";
import { FormMessage } from "@/components/ui/form-message";
import { SubmitButton } from "@/components/ui/submit-button";
import { Pending, useActionForm } from "@/components/ui/action-form";

export function SettingsForm({ profile, email }: { profile: Profile; email: string }) {
  const { t, locale } = useI18n();
  const { state, action, onSubmit, pending } = useActionForm(updateProfile);
  const fe = state.fieldErrors ?? {};
  return (
    <form action={action} onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-2" noValidate>
      <Pending value={pending}>
      <Field label={t.settings.email} htmlFor="s-email">
        <Input id="s-email" value={email} disabled readOnly />
      </Field>
      <Field label={t.settings.role} htmlFor="s-role">
        <Input id="s-role" value={t.roles[profile.role]} disabled readOnly />
      </Field>
      <Field label={t.auth.fullName} htmlFor="s-name" required error={fe.full_name}>
        <Input id="s-name" name="full_name" defaultValue={profile.full_name} maxLength={120} required />
      </Field>
      <Field label={t.auth.phone} htmlFor="s-phone" error={fe.phone}>
        <Input id="s-phone" name="phone" type="tel" defaultValue={profile.phone ?? ""} placeholder={t.auth.phonePlaceholder} />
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
      <div className="space-y-3 sm:col-span-2">
        <FormMessage state={state} />
        <SubmitButton pendingLabel={t.common.saving}>{t.common.save}</SubmitButton>
      </div>
    </Pending>
    </form>
  );
}
