"use client";

import { CheckCheck, HandHelping, PackageCheck, Undo2 } from "lucide-react";
import { deliveryAction } from "@/actions/deliveries";
import { useI18n } from "@/lib/i18n/client";
import { Textarea } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";
import { ActionForm } from "./action-form";

export function DeliveryActions({ id, status, mine }: { id: string; status: string; mine: boolean }) {
  const { t } = useI18n();
  const v = t.volunteer;
  const hidden = (action: string) => (
    <>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="action" value={action} />
    </>
  );

  if (!mine && status === "open") {
    return (
      <ActionForm action={deliveryAction}>
        {hidden("claim")}
        <SubmitButton size="sm">
          <HandHelping className="size-4" aria-hidden /> {v.take}
        </SubmitButton>
      </ActionForm>
    );
  }
  if (!mine) return null;

  return (
    <div className="flex flex-wrap items-start gap-2">
      {status === "assigned" ? (
        <>
          <ActionForm action={deliveryAction}>
            {hidden("picked_up")}
            <SubmitButton size="sm">
              <PackageCheck className="size-4" aria-hidden /> {v.pickedUp}
            </SubmitButton>
          </ActionForm>
          <ActionForm action={deliveryAction}>
            {hidden("release")}
            <SubmitButton size="sm" variant="ghost">
              <Undo2 className="size-4" aria-hidden /> {v.release}
            </SubmitButton>
          </ActionForm>
        </>
      ) : null}
      {status === "picked_up" ? (
        <ActionForm action={deliveryAction} className="w-full max-w-md space-y-2">
          {hidden("delivered")}
          <label className="block text-xs font-medium text-muted">
            {v.deliveredNote}
            <Textarea name="note" maxLength={500} rows={2} placeholder={v.deliveredNotePlaceholder} className="mt-1 min-h-0" />
          </label>
          <SubmitButton size="sm">
            <CheckCheck className="size-4" aria-hidden /> {v.delivered}
          </SubmitButton>
        </ActionForm>
      ) : null}
    </div>
  );
}
