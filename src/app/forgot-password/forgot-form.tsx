"use client";

import Link from "next/link";
import { requestPasswordReset } from "@/actions/auth";
import { useI18n } from "@/lib/i18n/client";
import { Field, Input } from "@/components/ui/field";
import { FormMessage } from "@/components/ui/form-message";
import { SubmitButton } from "@/components/ui/submit-button";
import { Pending, useActionForm } from "@/components/ui/action-form";

export function ForgotForm() {
  const { t } = useI18n();
  const { state, action, onSubmit, pending } = useActionForm(requestPasswordReset);
  const fe = state.fieldErrors ?? {};
  return (
    <form action={action} onSubmit={onSubmit} className="space-y-5" noValidate>
      <Pending value={pending}>
      {state.ok ? (
        <FormMessage state={state} />
      ) : (
        <>
          <Field label={t.auth.email} htmlFor="email" required error={fe.email}>
            <Input id="email" name="email" type="email" autoComplete="email" required aria-invalid={!!fe.email} />
          </Field>
          {state.error ? <FormMessage state={state} /> : null}
          <SubmitButton size="lg" className="w-full" pendingLabel={t.common.sending}>
            {t.auth.forgotSubmit}
          </SubmitButton>
        </>
      )}
      <Link href="/login" className="block text-center text-sm font-semibold text-accent-text hover:underline">
        {t.auth.backToLogin}
      </Link>
    </Pending>
    </form>
  );
}
