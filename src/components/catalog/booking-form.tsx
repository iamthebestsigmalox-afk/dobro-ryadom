"use client";

import Link from "next/link";
import { CalendarCheck } from "lucide-react";
import { reserveProduct } from "@/actions/reservations";
import { fmt } from "@/lib/i18n";
import { useI18n } from "@/lib/i18n/client";
import { buttonClass } from "@/components/ui/button";
import { Checkbox, Field, Input, Textarea } from "@/components/ui/field";
import { FormMessage } from "@/components/ui/form-message";
import { SubmitButton } from "@/components/ui/submit-button";
import { Pending, useActionForm } from "@/components/ui/action-form";

export function BookingForm({
  productId,
  unit,
  max,
  minPickup,
  maxPickup,
  windowLabel,
  cold,
  discrete,
}: {
  productId: string;
  unit: string;
  max: number;
  minPickup: string;
  maxPickup: string;
  windowLabel: { from: string; to: string };
  cold: boolean;
  discrete: boolean;
}) {
  const { t } = useI18n();
  const { state, action, onSubmit, pending } = useActionForm(reserveProduct);
  const fe = state.fieldErrors ?? {};
  const unitLabel = t.units[unit as keyof typeof t.units] ?? unit;

  if (state.ok) {
    return (
      <div className="space-y-4">
        <FormMessage state={state} />
        <Link href="/dashboard/recipient/reservations" className={buttonClass("primary", "md", "w-full")}>
          {t.booking.goToReservations}
        </Link>
      </div>
    );
  }

  return (
    <form action={action} onSubmit={onSubmit} className="space-y-4" noValidate>
      <Pending value={pending}>
      <input type="hidden" name="product_id" value={productId} />
      <Field label={fmt(t.booking.quantity, { unit: unitLabel })} htmlFor="b-qty" required hint={fmt(t.booking.maxHint, { n: max, unit: unitLabel })} error={fe.quantity}>
        <Input id="b-qty" name="quantity" type="number" inputMode="decimal" min={discrete ? 1 : 0.1} step={discrete ? 1 : 0.1} max={max} defaultValue={Math.min(max, discrete ? Math.max(1, Math.floor(max / 2)) : max)} required aria-invalid={!!fe.quantity} />
      </Field>
      <Field label={t.booking.pickupAt} htmlFor="b-time" required hint={fmt(t.booking.pickupHint, windowLabel)} error={fe.pickup_at}>
        <Input id="b-time" name="pickup_at" type="datetime-local" min={minPickup} max={maxPickup} defaultValue={minPickup} required aria-invalid={!!fe.pickup_at} />
      </Field>
      <Checkbox name="needs_delivery" label={t.booking.needsDelivery} description={t.booking.needsDeliveryHint} />
      {cold ? <Checkbox name="cold_chain" required label={t.booking.coldChain} /> : null}
      <Field label={t.booking.comment} htmlFor="b-comment" optionalLabel={t.common.optional} error={fe.comment}>
        <Textarea id="b-comment" name="comment" maxLength={500} rows={3} />
      </Field>
      {state.error ? <FormMessage state={state} /> : null}
      <SubmitButton size="lg" className="w-full" pendingLabel={t.common.sending}>
        <CalendarCheck className="size-5" aria-hidden />
        {t.booking.submit}
      </SubmitButton>
      <p className="text-xs leading-relaxed text-subtle">{t.booking.rules}</p>
    </Pending>
    </form>
  );
}
