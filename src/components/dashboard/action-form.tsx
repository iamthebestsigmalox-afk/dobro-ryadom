"use client";

import type { ReactNode } from "react";
import type { ActionState } from "@/lib/types";
import { Alert } from "@/components/ui/alert";
import { Pending, useActionForm } from "@/components/ui/action-form";

// Универсальная форма действия: показывает ошибку под формой, успех — через revalidate
export function ActionForm({
  action,
  children,
  className,
}: {
  action: (prev: ActionState, formData: FormData) => Promise<ActionState>;
  children: ReactNode;
  className?: string;
}) {
  const { state, action: formAction, onSubmit, pending } = useActionForm(action);
  return (
    <form action={formAction} onSubmit={onSubmit} className={className}>
      <Pending value={pending}>
        {children}
        {state.error ? (
          <Alert tone="danger" className="mt-3">
            {state.error}
          </Alert>
        ) : null}
      </Pending>
    </form>
  );
}
