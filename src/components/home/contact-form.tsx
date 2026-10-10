"use client";

import { Send } from "lucide-react";
import { submitContactRequest } from "@/actions/contact";
import { CITIES } from "@/lib/constants";
import { useI18n } from "@/lib/i18n/client";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { FormMessage } from "@/components/ui/form-message";
import { SubmitButton } from "@/components/ui/submit-button";
import { Pending, useActionForm } from "@/components/ui/action-form";

export function ContactForm() {
  const { t, locale } = useI18n();
  const { state, action, onSubmit, pending } = useActionForm(submitContactRequest);
  const c = t.home.contact;
  const fe = state.fieldErrors ?? {};

  if (state.ok) return <FormMessage state={state} />;

  return (
    <form action={action} onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-2" noValidate>
      <Pending value={pending}>
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
      <Field label={c.name} htmlFor="c-name" required error={fe.name}>
        <Input id="c-name" name="name" required maxLength={120} autoComplete="name" aria-invalid={!!fe.name} />
      </Field>
      <Field label={c.organization} htmlFor="c-org" optionalLabel={t.common.optional}>
        <Input id="c-org" name="organization" maxLength={160} autoComplete="organization" />
      </Field>
      <Field label={c.phone} htmlFor="c-phone" required error={fe.phone}>
        <Input id="c-phone" name="phone" type="tel" required placeholder="+998 90 123 45 67" autoComplete="tel" aria-invalid={!!fe.phone} />
      </Field>
      <Field label={c.email} htmlFor="c-email" optionalLabel={t.common.optional} error={fe.email}>
        <Input id="c-email" name="email" type="email" autoComplete="email" aria-invalid={!!fe.email} />
      </Field>
      <Field label={c.kind} htmlFor="c-kind" required>
        <Select id="c-kind" name="kind" defaultValue="store">
          {Object.entries(c.kinds).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </Select>
      </Field>
      <Field label={c.city} htmlFor="c-city" optionalLabel={t.common.optional}>
        <Select id="c-city" name="city" defaultValue="">
          <option value="">—</option>
          {CITIES.map((city) => (
            <option key={city.slug} value={city.slug}>
              {city[locale]}
            </option>
          ))}
        </Select>
      </Field>
      <Field label={c.message} htmlFor="c-msg" optionalLabel={t.common.optional} className="sm:col-span-2" error={fe.message}>
        <Textarea id="c-msg" name="message" maxLength={2000} rows={4} />
      </Field>
      <div className="space-y-3 sm:col-span-2">
        {state.error ? <FormMessage state={state} /> : null}
        <SubmitButton size="lg" className="w-full sm:w-auto" pendingLabel={t.common.sending}>
          <Send className="size-4" aria-hidden />
          {c.submit}
        </SubmitButton>
        <p className="text-xs text-subtle">{c.privacy}</p>
      </div>
    </Pending>
    </form>
  );
}
