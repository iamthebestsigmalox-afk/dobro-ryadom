"use client";

import { useState } from "react";
import { updatePassword } from "@/actions/auth";
import { useI18n } from "@/lib/i18n/client";
import { Field, Input } from "@/components/ui/field";
import { FormMessage } from "@/components/ui/form-message";
import { SubmitButton } from "@/components/ui/submit-button";
import { Pending, useActionForm } from "@/components/ui/action-form";
import { PasswordStrengthIndicator } from "@/components/ui/password-strength-indicator";

type Mode = "change" | "reset";

export function PasswordForm({ mode = "change" }: { mode?: Mode }) {
  const { t } = useI18n();
  const { state, action, onSubmit, pending } = useActionForm(updatePassword);
  const fe = state.fieldErrors ?? {};

  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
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
            <div className="relative">
              <Input
                id="current-password"
                name="current-password"
                type={showCurrent ? "text" : "password"}
                autoComplete="current-password"
                required
                aria-invalid={!!fe.current}
              />
              <button
                type="button"
                className="absolute right-2 top-1/2 -translate-y-1/2 text-muted opacity-50 transition-opacity hover:opacity-100"
                onClick={() => setShowCurrent((value) => !value)}
                aria-label={showCurrent ? t.auth.hidePassword : t.auth.showPassword}
              >
                {showCurrent ? "🙈" : "👁️"}
              </button>
            </div>
          </Field>
        ) : null}

        <Field
          label={t.auth.newPassword}
          htmlFor="new-password"
          hint={t.auth.newPasswordHint}
          error={fe.newPassword ?? fe.new}
          required
        >
          <div className="relative">
            <Input
              id="new-password"
              name="new-password"
              type={showNew ? "text" : "password"}
              autoComplete="new-password"
              minLength={4}
              required
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
              aria-invalid={!!(fe.newPassword ?? fe.new)}
            />
            <button
              type="button"
              className="absolute right-2 top-1/2 -translate-y-1/2 text-muted opacity-50 transition-opacity hover:opacity-100"
              onClick={() => setShowNew((value) => !value)}
              aria-label={showNew ? t.auth.hidePassword : t.auth.showPassword}
            >
              {showNew ? "🙈" : "👁️"}
            </button>
          </div>
        </Field>

        <PasswordStrengthIndicator password={newPassword} />

        <Field
          label={t.auth.confirmPassword}
          htmlFor="confirm-password"
          hint={t.auth.confirmPasswordHint}
          error={fe.confirmPassword ?? fe.confirm}
          required
        >
          <div className="relative">
            <Input
              id="confirm-password"
              name="confirm-password"
              type={showConfirm ? "text" : "password"}
              autoComplete="new-password"
              minLength={4}
              required
              aria-invalid={!!(fe.confirmPassword ?? fe.confirm)}
            />
            <button
              type="button"
              className="absolute right-2 top-1/2 -translate-y-1/2 text-muted opacity-50 transition-opacity hover:opacity-100"
              onClick={() => setShowConfirm((value) => !value)}
              aria-label={showConfirm ? t.auth.hidePassword : t.auth.showPassword}
            >
              {showConfirm ? "🙈" : "👁️"}
            </button>
          </div>
        </Field>

        <FormMessage state={state} />

        <SubmitButton pendingLabel={t.common.saving}>
          {mode === "reset" ? t.auth.resetSubmit : t.auth.changePassword}
        </SubmitButton>
      </Pending>
    </form>
  );
}
