"use client";

import { updatePassword } from "@/actions/auth";
import { useI18n } from "@/lib/i18n/client";
import { Field, Input } from "@/components/ui/field";
import { FormMessage } from "@/components/ui/form-message";
import { SubmitButton } from "@/components/ui/submit-button";
import { Pending, useActionForm } from "@/components/ui/action-form";

export function PasswordForm() {
  const { t } = useI18n();
  const { state, action, onSubmit, pending } = useActionForm(updatePassword);
  const fe = state.fieldErrors ?? {};
  return (
    <form action={action} onSubmit={onSubmit} className="space-y-4" noValidate>
      <Pending value={pending}>
      <Field label={t.auth.newPassword} htmlFor="new-password" required hint={t.auth.passwordHint} error={fe.password}>
        <Input id="new-password" name="password" type="password" autoComplete="new-password" minLength={8} required aria-invalid={!!fe.password} />
      </Field>
      <FormMessage state={state} />
      <SubmitButton pendingLabel={t.common.saving}>{t.auth.resetSubmit}</SubmitButton>
    </Pending>
    </form>
  );
}
