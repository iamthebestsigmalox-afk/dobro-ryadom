"use client";

import Link from "next/link";
import { LogIn } from "lucide-react";
import { signIn } from "@/actions/auth";
import { useI18n } from "@/lib/i18n/client";
import { Field, Input } from "@/components/ui/field";
import { FormMessage } from "@/components/ui/form-message";
import { SubmitButton } from "@/components/ui/submit-button";
import { Pending, useActionForm } from "@/components/ui/action-form";

export function LoginForm({ next }: { next?: string }) {
  const { t } = useI18n();
  const { state, action, onSubmit, pending } = useActionForm(signIn);
  const fe = state.fieldErrors ?? {};
  return (
    <form action={action} onSubmit={onSubmit} className="space-y-5" noValidate>
      <Pending value={pending}>
      {next ? <input type="hidden" name="next" value={next} /> : null}
      <Field label={t.auth.email} htmlFor="email" required error={fe.email}>
        <Input id="email" name="email" type="email" autoComplete="email" required aria-invalid={!!fe.email} />
      </Field>
      <Field
        label={
          <span className="flex w-full justify-between">
            {t.auth.password}
          </span>
        }
        htmlFor="password"
        required
        error={fe.password}
      >
        <Input id="password" name="password" type="password" autoComplete="current-password" required aria-invalid={!!fe.password} />
      </Field>
      <div className="flex justify-end">
        <Link href="/forgot-password" className="text-sm font-semibold text-accent-text hover:underline">
          {t.auth.forgot}
        </Link>
      </div>
      {state.error ? <FormMessage state={state} /> : null}
      <SubmitButton size="lg" className="w-full" pendingLabel={t.common.loading}>
        <LogIn className="size-5" aria-hidden />
        {t.auth.loginSubmit}
      </SubmitButton>
      <p className="text-center text-sm text-muted">
        {t.auth.noAccount}{" "}
        <Link href="/register" className="font-semibold text-accent-text hover:underline">
          {t.nav.register}
        </Link>
      </p>
    </Pending>
    </form>
  );
}
