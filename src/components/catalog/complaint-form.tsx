"use client";

import { Flag } from "lucide-react";
import { fileComplaint } from "@/actions/complaints";
import { COMPLAINT_REASONS } from "@/lib/constants";
import { useI18n } from "@/lib/i18n/client";
import { Field, Select, Textarea } from "@/components/ui/field";
import { FormMessage } from "@/components/ui/form-message";
import { SubmitButton } from "@/components/ui/submit-button";
import { Pending, useActionForm } from "@/components/ui/action-form";

export function ComplaintForm({ productId }: { productId: string }) {
  const { t } = useI18n();
  const { state, action, onSubmit, pending } = useActionForm(fileComplaint);
  const fe = state.fieldErrors ?? {};

  return (
    <details className="group rounded-2xl border border-line bg-surface p-4 open:shadow-soft">
      <summary className="flex cursor-pointer list-none items-center gap-2 text-sm font-semibold text-muted hover:text-fg">
        <Flag className="size-4" aria-hidden />
        {t.complaint.button}
      </summary>
      <div className="mt-4">
        {state.ok ? (
          <FormMessage state={state} />
        ) : (
          <form action={action} onSubmit={onSubmit} className="space-y-3">
      <Pending value={pending}>
            <input type="hidden" name="product_id" value={productId} />
            <Field label={t.complaint.reason} htmlFor="cm-reason" required>
              <Select id="cm-reason" name="reason" defaultValue="expired">
                {COMPLAINT_REASONS.map((r) => (
                  <option key={r} value={r}>
                    {t.complaintReasons[r]}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label={t.complaint.details} htmlFor="cm-details" required hint={t.complaint.detailsHint} error={fe.details}>
              <Textarea id="cm-details" name="details" minLength={10} maxLength={2000} rows={3} required aria-invalid={!!fe.details} />
            </Field>
            {state.error ? <FormMessage state={state} /> : null}
            <SubmitButton variant="dark" size="sm" pendingLabel={t.common.sending}>
              {t.complaint.submit}
            </SubmitButton>
            <p className="text-xs text-subtle">{t.complaint.notice}</p>
          </Pending>
    </form>
        )}
      </div>
    </details>
  );
}
