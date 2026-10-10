"use client";

import { createContext, startTransition, useActionState, useContext, type FormEvent, type ReactNode } from "react";
import { initialActionState, type ActionState } from "@/lib/types";

type Action = (prev: ActionState, formData: FormData) => Promise<ActionState>;

const PendingContext = createContext(false);

export function usePendingContext() {
  return useContext(PendingContext);
}

// Отправка формы без автоматического сброса полей: React сбрасывает <form action>
// после каждого вызова, и при ошибке валидации пользователь потерял бы введённое.
// onSubmit отменяет нативную отправку и запускает действие в transition (сброса нет),
// а атрибут action оставляет POST-отправку Server Action до гидратации страницы —
// данные формы никогда не попадают в URL.
export function useActionForm(action: Action) {
  const [state, dispatch, pending] = useActionState(action, initialActionState);
  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const submitter = (event.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
    const formData = new FormData(event.currentTarget, submitter ?? undefined);
    startTransition(() => dispatch(formData));
  };
  return { state, action: dispatch, onSubmit, pending };
}

export function Pending({ value, children }: { value: boolean; children: ReactNode }) {
  return <PendingContext value={value}>{children}</PendingContext>;
}
