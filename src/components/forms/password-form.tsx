"use client";

import { useState } from "react";
import { KeyRound } from "lucide-react";
import { updatePassword } from "@/actions/auth";
import { useI18n } from "@/lib/i18n/client";
import { Field } from "@/components/ui/field";
import { FormMessage } from "@/components/ui/form-message";
import { PasswordInput } from "@/components/ui/password-input";
import { SubmitButton } from "@/components/ui/submit-button";
import { Pending, useActionForm } from "@/components/ui/action-form";
import { PasswordStrengthIndicator } from "@/components/ui/password-strength-indicator";

type Mode = "change" | "reset";

export function PasswordForm({ mode = "change" }: { mode?: Mode }) {
  const { t } = useI18n();
  const { state, action, onSubmit, pending } = useActionForm(updatePassword);
  const fe = state.fieldErrors ?? {};

  // В состоянии хранится только новый пароль — он нужен индикатору надёжности.
  // Текущий и подтверждающий пароли остаются только в полях формы.
  const [newPassword, setNewPassword] = useState("");

  return (
    <form action={action} onSubmit={onSubmit} className="space-y-4" noValidate>
      <Pending value={pending}>
        <input type="hidden" name="mode" value={mode} />

        {mode === "change" ? (
          <Field
            label={t.auth.currentPassword}
            htmlFor="current-password"
            hint={t.auth.currentPasswordHint}
            error={fe.current}
            required
          >
            <PasswordInput
              id="current-password"
              name="current-password"
              autoComplete="current-password"
              required
              aria-invalid={!!fe.current}
            />
          </Field>
        ) : null}

        <Field
          label={t.auth.newPassword}
          htmlFor="new-password"
          hint={t.auth.newPasswordHint}
          error={fe.newPassword ?? fe.new}
          required
        >
          <PasswordInput
            id="new-password"
            name="new-password"
            autoComplete="new-password"
            minLength={4}
            required
            value={newPassword}
            onChange={(event) => setNewPassword(event.target.value)}
            aria-invalid={!!(fe.newPassword ?? fe.new)}
          />
        </Field>

        <PasswordStrengthIndicator password={newPassword} />

        <Field
          label={t.auth.confirmPassword}
          htmlFor="confirm-password"
          hint={t.auth.confirmPasswordHint}
          error={fe.confirmPassword ?? fe.confirm}
          required
        >
          <PasswordInput
            id="confirm-password"
            name="confirm-password"
            autoComplete="new-password"
            minLength={4}
            required
            aria-invalid={!!(fe.confirmPassword ?? fe.confirm)}
          />
        </Field>

        <FormMessage state={state} />

        <SubmitButton className="w-full sm:w-auto" pendingLabel={t.common.saving}>
          <KeyRound className="size-4" aria-hidden />
          {mode === "reset" ? t.auth.resetSubmit : t.auth.changePassword}
        </SubmitButton>
      </Pending>
    </form>
  );
}
