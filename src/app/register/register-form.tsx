"use client";

import Link from "next/link";
import { useState } from "react";
import { Building2, HandHeart, MailCheck, Store, Truck, UserPlus } from "lucide-react";
import { signUp } from "@/actions/auth";
import { CITIES, DONOR_TYPES, RECIPIENT_TYPES } from "@/lib/constants";
import { fmt } from "@/lib/i18n";
import { useI18n } from "@/lib/i18n/client";
import { cn } from "@/lib/cn";
import { Alert } from "@/components/ui/alert";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { FormMessage } from "@/components/ui/form-message";
import { SubmitButton } from "@/components/ui/submit-button";
import { Pending, useActionForm } from "@/components/ui/action-form";

type Role = "donor" | "recipient" | "volunteer";
const ROLE_ICONS = { donor: Store, recipient: HandHeart, volunteer: Truck };

export function RegisterForm({ initialRole }: { initialRole: Role }) {
  const { t, locale } = useI18n();
  const [role, setRole] = useState<Role>(initialRole);
  const { state, action, onSubmit, pending } = useActionForm(signUp);
  const fe = state.fieldErrors ?? {};
  const hasOrg = role !== "volunteer";
  const orgTypes = role === "donor" ? DONOR_TYPES : RECIPIENT_TYPES;

  if (state.ok && state.data?.checkEmail) {
    return (
      <Alert tone="success" title={t.auth.checkEmailTitle}>
        <span className="flex items-start gap-2">
          <MailCheck className="mt-0.5 size-4 shrink-0" aria-hidden />
          {fmt(t.auth.checkEmail, { email: String(state.data.checkEmail) })}
        </span>
      </Alert>
    );
  }

  const section = "rounded-2xl border border-line bg-surface p-5 shadow-soft sm:p-6";

  return (
    <form action={action} onSubmit={onSubmit} className="space-y-6" noValidate>
      <Pending value={pending}>
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
      <input type="hidden" name="role" value={role} />

      <fieldset>
        <legend className="mb-3 text-sm font-semibold text-fg">{t.auth.roleQuestion}</legend>
        <div className="grid gap-3 sm:grid-cols-3">
          {(["donor", "recipient", "volunteer"] as const).map((r) => {
            const Icon = ROLE_ICONS[r];
            const selected = r === role;
            return (
              <button
                key={r}
                type="button"
                onClick={() => setRole(r)}
                aria-pressed={selected}
                className={cn(
                  "rounded-2xl border-2 p-4 text-left transition",
                  selected ? "border-brand-500 bg-accent-soft shadow-soft" : "border-line bg-surface hover:border-line-strong",
                )}
              >
                <span className={cn("grid size-10 place-items-center rounded-xl", selected ? "bg-brand-500 text-white" : "bg-surface-2 text-muted")}>
                  <Icon className="size-5" aria-hidden />
                </span>
                <span className="mt-3 block text-sm font-bold text-fg">{t.auth.roles[r].title}</span>
                <span className="mt-1 block text-xs leading-snug text-muted">{t.auth.roles[r].text}</span>
              </button>
            );
          })}
        </div>
      </fieldset>

      <Alert tone="info">{hasOrg ? t.auth.verificationNote : t.auth.volunteerNote}</Alert>

      {hasOrg ? (
        <div className={section}>
          <h2 className="mb-4 flex items-center gap-2 font-bold text-fg">
            <Building2 className="size-5 text-brand-500" aria-hidden />
            {t.auth.organization}
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t.auth.orgType} htmlFor="org_type" required error={fe.org_type}>
              <Select id="org_type" name="org_type" key={role} defaultValue={orgTypes[0]}>
                {orgTypes.map((ot) => (
                  <option key={ot} value={ot}>
                    {t.orgTypes[ot]}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label={t.auth.orgName} htmlFor="org_name" required error={fe.org_name}>
              <Input id="org_name" name="org_name" maxLength={160} required aria-invalid={!!fe.org_name} />
            </Field>
            <Field label={t.auth.legalName} htmlFor="legal_name" required error={fe.legal_name}>
              <Input id="legal_name" name="legal_name" maxLength={200} required aria-invalid={!!fe.legal_name} />
            </Field>
            <Field label={t.auth.taxId} htmlFor="tax_id" required hint={t.auth.taxIdHint} error={fe.tax_id}>
              <Input id="tax_id" name="tax_id" inputMode="numeric" pattern="[0-9]{9}|[0-9]{14}" maxLength={14} required aria-invalid={!!fe.tax_id} />
            </Field>
            <Field label={t.auth.address} htmlFor="address" required error={fe.address} className="sm:col-span-2">
              <Input id="address" name="address" maxLength={300} required aria-invalid={!!fe.address} />
            </Field>
            <Field label={t.auth.workingHours} htmlFor="working_hours" optionalLabel={t.common.optional}>
              <Input id="working_hours" name="working_hours" maxLength={200} placeholder={t.auth.workingHoursPlaceholder} />
            </Field>
            <Field label={t.auth.orgDescription} htmlFor="description" optionalLabel={t.common.optional} className="sm:col-span-2">
              <Textarea id="description" name="description" maxLength={2000} rows={3} />
            </Field>
          </div>
        </div>
      ) : null}

      <div className={section}>
        <h2 className="mb-4 font-bold text-fg">{hasOrg ? t.auth.personal : t.auth.account}</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t.auth.fullName} htmlFor="full_name" required error={fe.full_name}>
            <Input id="full_name" name="full_name" autoComplete="name" maxLength={120} required aria-invalid={!!fe.full_name} />
          </Field>
          <Field label={t.auth.phone} htmlFor="phone" required error={fe.phone}>
            <Input id="phone" name="phone" type="tel" autoComplete="tel" placeholder={t.auth.phonePlaceholder} required aria-invalid={!!fe.phone} />
          </Field>
          <Field label={t.auth.city} htmlFor="city" required error={fe.city}>
            <Select id="city" name="city" defaultValue="tashkent">
              {CITIES.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {c[locale]}
                </option>
              ))}
            </Select>
          </Field>
          <Field label={t.auth.email} htmlFor="reg-email" required error={fe.email}>
            <Input id="reg-email" name="email" type="email" autoComplete="email" required aria-invalid={!!fe.email} />
          </Field>
          <Field label={t.auth.password} htmlFor="reg-password" required hint={t.auth.passwordHint} error={fe.password} className="sm:col-span-2">
            <Input id="reg-password" name="password" type="password" autoComplete="new-password" minLength={8} required aria-invalid={!!fe.password} />
          </Field>
        </div>
      </div>

      <label className="flex items-start gap-3 text-sm text-fg">
        <input type="checkbox" name="agree" className="mt-0.5 size-4.5 accent-brand-600" required />
        <span>
          {t.auth.agree.split(/(\{terms\}|\{privacy\})/).map((part, i) =>
            part === "{terms}" ? (
              <Link key={i} href="/terms" target="_blank" className="font-semibold text-accent-text underline">
                {t.auth.agreeTerms}
              </Link>
            ) : part === "{privacy}" ? (
              <Link key={i} href="/privacy" target="_blank" className="font-semibold text-accent-text underline">
                {t.auth.agreePrivacy}
              </Link>
            ) : (
              part
            ),
          )}
        </span>
      </label>
      {fe.agree ? <p className="-mt-4 text-xs font-medium text-red-600">{fe.agree}</p> : null}

      {state.error ? <FormMessage state={state} /> : null}
      <SubmitButton size="lg" className="w-full sm:w-auto" pendingLabel={t.common.sending}>
        <UserPlus className="size-5" aria-hidden />
        {t.auth.registerSubmit}
      </SubmitButton>
      <p className="text-sm text-muted">
        {t.auth.hasAccount}{" "}
        <Link href="/login" className="font-semibold text-accent-text hover:underline">
          {t.nav.login}
        </Link>
      </p>
    </Pending>
    </form>
  );
}
