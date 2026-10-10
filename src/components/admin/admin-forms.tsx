"use client";

import type { ReactNode } from "react";
import { useI18n } from "@/lib/i18n/client";
import type { ActionState } from "@/lib/types";
import { cn } from "@/lib/cn";
import { Checkbox, Input, Textarea } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";
import { ActionForm } from "@/components/dashboard/action-form";

type Action = (prev: ActionState, formData: FormData) => Promise<ActionState>;
type Variant = "primary" | "secondary" | "ghost" | "danger" | "soft" | "dark";

function Hidden({ fields }: { fields: Record<string, string> }) {
  return (
    <>
      {Object.entries(fields).map(([k, v]) => (
        <input key={k} type="hidden" name={k} value={v} />
      ))}
    </>
  );
}

export function AdminButton({ action, fields, children, variant = "secondary" }: { action: Action; fields: Record<string, string>; children: ReactNode; variant?: Variant }) {
  return (
    <ActionForm action={action}>
      <Hidden fields={fields} />
      <SubmitButton size="sm" variant={variant}>
        {children}
      </SubmitButton>
    </ActionForm>
  );
}

// Действие с обязательной (или необязательной) причиной
export function AdminReasonForm({
  action,
  fields,
  label,
  variant = "secondary",
  required = true,
  name = "reason",
  extra,
}: {
  action: Action;
  fields: Record<string, string>;
  label: string;
  variant?: Variant;
  required?: boolean;
  name?: string;
  extra?: ReactNode;
}) {
  const { t } = useI18n();
  const tone =
    variant === "danger"
      ? "text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-500/10"
      : variant === "primary"
        ? "bg-brand-500 text-white hover:bg-brand-600 dark:text-navy-950"
        : "border border-line-strong text-fg hover:bg-surface-2";
  return (
    <details className="group">
      <summary className={cn("inline-flex h-9 cursor-pointer list-none items-center rounded-xl px-3.5 text-sm font-semibold transition", tone)}>{label}</summary>
      <ActionForm action={action} className="mt-2 w-80 max-w-full space-y-2 rounded-xl border border-line bg-bg-subtle p-3">
        <Hidden fields={fields} />
        <Textarea name={name} required={required} maxLength={1000} rows={2} placeholder={t.admin.reasonPlaceholder} className="min-h-0" />
        {extra}
        <SubmitButton size="sm" variant={variant === "danger" ? "danger" : "primary"}>
          {label}
        </SubmitButton>
      </ActionForm>
    </details>
  );
}

export function LimitForm({ action, id, value }: { action: Action; id: string; value: number }) {
  const { t } = useI18n();
  return (
    <ActionForm action={action} className="flex items-end gap-2">
      <input type="hidden" name="id" value={id} />
      <label className="text-xs font-medium text-muted">
        {t.admin.reservationLimit}
        <Input name="limit" type="number" min={0} max={100} defaultValue={value} className="mt-1 h-9 w-24 py-1" />
      </label>
      <SubmitButton size="sm" variant="secondary">
        {t.admin.saveLimit}
      </SubmitButton>
    </ActionForm>
  );
}

export function BlockCheckbox() {
  const { t } = useI18n();
  return <Checkbox name="block" label={t.admin.blockProduct} />;
}
