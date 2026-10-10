"use client";

import { Check, PackageCheck, X } from "lucide-react";
import { reservationAction } from "@/actions/reservations";
import { useI18n } from "@/lib/i18n/client";
import { Checkbox, Input, Textarea } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";
import { ActionForm } from "./action-form";

const detailsClass = "group rounded-xl border border-line bg-surface open:bg-bg-subtle open:p-3";
const summaryClass =
  "inline-flex cursor-pointer list-none items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-semibold transition group-open:mb-3 group-open:bg-transparent group-open:px-0 group-open:py-0 group-open:text-fg";

export function DonorReservationActions({ id, status, boxes }: { id: string; status: string; boxes: number | null }) {
  const { t } = useI18n();
  const s = t.store;
  return (
    <div className="flex flex-wrap items-start gap-2">
      {status === "pending" ? (
        <details className={detailsClass}>
          <summary className={`${summaryClass} bg-brand-500 text-white dark:text-navy-950`}>
            <Check className="size-4" aria-hidden /> {s.confirm}
          </summary>
          <ActionForm action={reservationAction} className="w-72 max-w-full space-y-2">
            <input type="hidden" name="id" value={id} />
            <input type="hidden" name="action" value="confirm" />
            <label className="block text-xs font-medium text-muted">
              {s.boxes}
              <Input name="boxes" type="number" min={1} max={1000} defaultValue={boxes ?? 1} className="mt-1" />
            </label>
            <label className="block text-xs font-medium text-muted">
              {s.confirmNote}
              <Textarea name="note" maxLength={500} rows={2} className="mt-1 min-h-0" />
            </label>
            <SubmitButton size="sm">{s.confirm}</SubmitButton>
          </ActionForm>
        </details>
      ) : null}
      {status === "confirmed" ? (
        <ActionForm action={reservationAction}>
          <input type="hidden" name="id" value={id} />
          <input type="hidden" name="action" value="hand_over" />
          <SubmitButton size="sm" title={s.handOverHint}>
            <PackageCheck className="size-4" aria-hidden /> {s.handOver}
          </SubmitButton>
        </ActionForm>
      ) : null}
      {status === "pending" || status === "confirmed" ? (
        <details className={detailsClass}>
          <summary className={`${summaryClass} text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-500/10`}>
            <X className="size-4" aria-hidden /> {s.reject}
          </summary>
          <ActionForm action={reservationAction} className="w-72 max-w-full space-y-2">
            <input type="hidden" name="id" value={id} />
            <input type="hidden" name="action" value="reject" />
            <label className="block text-xs font-medium text-muted">
              {s.rejectReason}
              <Textarea name="note" maxLength={500} rows={2} required className="mt-1 min-h-0" />
            </label>
            <SubmitButton size="sm" variant="danger">
              {s.reject}
            </SubmitButton>
          </ActionForm>
        </details>
      ) : null}
    </div>
  );
}

export function RecipientReservationActions({ id, status }: { id: string; status: string }) {
  const { t } = useI18n();
  const r = t.recipient;
  return (
    <div className="flex flex-wrap items-start gap-2">
      {["confirmed", "in_transit", "delivered"].includes(status) ? (
        <details className={detailsClass} open={status === "delivered"}>
          <summary className={`${summaryClass} bg-brand-500 text-white dark:text-navy-950`}>
            <PackageCheck className="size-4" aria-hidden /> {r.confirmReceipt}
          </summary>
          <ActionForm action={reservationAction} className="w-80 max-w-full space-y-3">
            <input type="hidden" name="id" value={id} />
            <input type="hidden" name="action" value="confirm_receipt" />
            <label className="block text-xs font-medium text-muted">
              {r.receiptNote}
              <Textarea name="note" maxLength={1000} rows={3} placeholder={r.receiptNotePlaceholder} className="mt-1" />
            </label>
            <Checkbox name="share_story" label={r.shareStory} />
            <SubmitButton size="sm">{r.confirmReceipt}</SubmitButton>
          </ActionForm>
        </details>
      ) : null}
      {status === "pending" || status === "confirmed" ? (
        <details className={detailsClass}>
          <summary className={`${summaryClass} text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-500/10`}>
            <X className="size-4" aria-hidden /> {r.cancel}
          </summary>
          <ActionForm action={reservationAction} className="w-72 max-w-full space-y-2">
            <p className="text-xs text-muted">{r.cancelConfirm}</p>
            <input type="hidden" name="id" value={id} />
            <input type="hidden" name="action" value="cancel" />
            <SubmitButton size="sm" variant="danger">
              {r.cancel}
            </SubmitButton>
          </ActionForm>
        </details>
      ) : null}
    </div>
  );
}
