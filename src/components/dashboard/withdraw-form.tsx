"use client";

import { Ban } from "lucide-react";
import { withdrawProduct } from "@/actions/products";
import { useI18n } from "@/lib/i18n/client";
import { Textarea } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";
import { ActionForm } from "./action-form";

export function WithdrawForm({ id }: { id: string }) {
  const { t } = useI18n();
  return (
    <details className="group">
      <summary className="inline-flex cursor-pointer list-none items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-semibold text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-500/10">
        <Ban className="size-4" aria-hidden /> {t.store.withdraw}
      </summary>
      <ActionForm action={withdrawProduct} className="mt-2 w-72 max-w-full space-y-2 rounded-xl border border-line bg-bg-subtle p-3 text-left">
        <p className="text-sm font-semibold text-fg">{t.store.withdrawTitle}</p>
        <p className="text-xs text-muted">{t.store.withdrawText}</p>
        <input type="hidden" name="id" value={id} />
        <Textarea name="reason" maxLength={500} rows={2} placeholder={t.store.withdrawReason} className="min-h-0" />
        <SubmitButton size="sm" variant="danger">
          {t.store.withdrawConfirm}
        </SubmitButton>
      </ActionForm>
    </details>
  );
}
