"use client";

import { FileText, Save, Store } from "lucide-react";
import { saveOrganization } from "@/actions/organizations";
import { CITIES, DONOR_TYPES, RECIPIENT_TYPES, cityCenter } from "@/lib/constants";
import { useI18n } from "@/lib/i18n/client";
import { type Organization, type OrganizationPrivate } from "@/lib/types";
import { Alert } from "@/components/ui/alert";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { FormMessage } from "@/components/ui/form-message";
import { SubmitButton } from "@/components/ui/submit-button";
import { LocationPicker } from "@/components/map";
import { Pending, useActionForm } from "@/components/ui/action-form";
import { SettingsSection } from "@/components/dashboard/settings-section";

export function OrgForm({
  kind,
  org,
  priv,
  defaults,
}: {
  kind: "donor" | "recipient";
  org: Organization | null;
  priv: OrganizationPrivate | null;
  defaults: { name: string; phone: string; email: string; city: string };
}) {
  const { t, locale } = useI18n();
  const { state, action, onSubmit, pending } = useActionForm(saveOrganization);
  const fe = state.fieldErrors ?? {};
  const types = kind === "donor" ? DONOR_TYPES : RECIPIENT_TYPES;
  const city = org?.city ?? defaults.city;

  return (
    <form action={action} onSubmit={onSubmit} className="space-y-6" noValidate>
      <Pending value={pending}>
        {org ? <Alert tone="info">{t.orgForm.reverifyWarning}</Alert> : null}

        <SettingsSection icon={Store} title={t.orgForm.publicSection} description={t.orgForm.publicHint}>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t.auth.orgType} htmlFor="org_type" required error={fe.org_type}>
              <Select id="org_type" name="org_type" defaultValue={org?.org_type ?? types[0]}>
                {types.map((ot) => (
                  <option key={ot} value={ot}>
                    {t.orgTypes[ot]}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label={t.auth.orgName} htmlFor="org_name" required error={fe.org_name}>
              <Input id="org_name" name="org_name" defaultValue={org?.name} maxLength={160} required aria-invalid={!!fe.org_name} />
            </Field>
            <Field label={t.auth.city} htmlFor="city" required error={fe.city}>
              <Select id="city" name="city" defaultValue={city}>
                {CITIES.map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c[locale]}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label={t.auth.address} htmlFor="address" required error={fe.address}>
              <Input id="address" name="address" defaultValue={org?.address} maxLength={300} required aria-invalid={!!fe.address} />
            </Field>
            <Field label={t.auth.workingHours} htmlFor="working_hours" optionalLabel={t.common.optional}>
              <Input id="working_hours" name="working_hours" defaultValue={org?.working_hours ?? ""} placeholder={t.auth.workingHoursPlaceholder} maxLength={200} />
            </Field>
            <Field label={t.auth.orgDescription} htmlFor="description" optionalLabel={t.common.optional} className="sm:col-span-2">
              <Textarea id="description" name="description" defaultValue={org?.description ?? ""} maxLength={2000} rows={3} />
            </Field>
            <div className="sm:col-span-2">
              <p className="mb-1.5 text-sm font-medium text-fg">{t.productForm.location}</p>
              <LocationPicker defaultValue={org?.lat && org?.lng ? { lat: org.lat, lng: org.lng } : null} center={cityCenter(city)} />
            </div>
          </div>
        </SettingsSection>

        <SettingsSection icon={FileText} title={t.orgForm.privateSection} description={t.orgForm.privateHint}>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t.auth.legalName} htmlFor="legal_name" required error={fe.legal_name}>
              <Input id="legal_name" name="legal_name" defaultValue={priv?.legal_name} maxLength={200} required />
            </Field>
            <Field label={t.auth.taxId} htmlFor="tax_id" required hint={t.auth.taxIdHint} error={fe.tax_id}>
              <Input id="tax_id" name="tax_id" defaultValue={priv?.tax_id} inputMode="numeric" maxLength={14} required />
            </Field>
            <Field label={t.orgForm.contactName} htmlFor="contact_name" required error={fe.contact_name}>
              <Input id="contact_name" name="contact_name" defaultValue={priv?.contact_name ?? defaults.name} maxLength={120} required />
            </Field>
            <Field label={t.orgForm.contactPhone} htmlFor="contact_phone" required error={fe.contact_phone}>
              <Input id="contact_phone" name="contact_phone" type="tel" defaultValue={priv?.contact_phone ?? defaults.phone} required />
            </Field>
            <Field label={t.orgForm.contactEmail} htmlFor="contact_email" optionalLabel={t.common.optional} error={fe.contact_email}>
              <Input id="contact_email" name="contact_email" type="email" defaultValue={priv?.contact_email ?? defaults.email} />
            </Field>
            {kind === "donor" ? (
              <Field label={t.orgForm.sanitaryInfo} htmlFor="sanitary_info" optionalLabel={t.common.optional}>
                <Input id="sanitary_info" name="sanitary_info" defaultValue={priv?.sanitary_info ?? ""} placeholder={t.orgForm.sanitaryPlaceholder} maxLength={300} />
              </Field>
            ) : null}
          </div>
        </SettingsSection>

        <div className="rounded-2xl border border-line bg-surface p-4 shadow-soft sm:flex sm:items-center sm:justify-between sm:gap-4">
          <div className="min-w-0 flex-1">
            <FormMessage state={state} />
          </div>
          <SubmitButton className="mt-3 w-full sm:mt-0 sm:w-auto" size="lg" pendingLabel={t.common.saving}>
            <Save className="size-4" aria-hidden />
            {org ? t.common.save : t.orgForm.create}
          </SubmitButton>
        </div>
      </Pending>
    </form>
  );
}
