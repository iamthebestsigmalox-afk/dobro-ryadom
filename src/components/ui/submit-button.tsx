"use client";

import { LoaderCircle } from "lucide-react";
import { useFormStatus } from "react-dom";
import type { ComponentProps } from "react";
import { buttonClass } from "./button";
import { usePendingContext } from "./action-form";

type Props = ComponentProps<"button"> & {
  variant?: Parameters<typeof buttonClass>[0];
  size?: Parameters<typeof buttonClass>[1];
  pendingLabel?: string;
};

// Кнопка отправки формы: блокируется и показывает индикатор во время запроса
export function SubmitButton({ variant = "primary", size = "md", className, children, pendingLabel, disabled, ...props }: Props) {
  const status = useFormStatus();
  const pending = usePendingContext() || status.pending;
  return (
    <button type="submit" disabled={pending || disabled} aria-busy={pending} className={buttonClass(variant, size, className)} {...props}>
      {pending ? <LoaderCircle className="size-4 animate-spin" aria-hidden /> : null}
      {pending && pendingLabel ? pendingLabel : children}
    </button>
  );
}
