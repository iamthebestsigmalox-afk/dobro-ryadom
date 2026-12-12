"use client";

import { useState } from "react";
import { CircleCheck, KeyRound, Lock, ShieldCheck } from "lucide-react";
import { useI18n } from "@/lib/i18n/client";
import { Button } from "@/components/ui/button";
import { PasswordForm } from "@/components/forms/password-form";
import { SettingsSection } from "./settings-section";

// Блок безопасности: по умолчанию пароль не показывается и поля скрыты.
// Форма открывается только по явному нажатию кнопки «Изменить пароль».
export function PasswordSection() {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [changed, setChanged] = useState(false);

  return (
    <SettingsSection icon={ShieldCheck} title={t.settings.password} description={t.settings.securityHint}>
      {open ? (
        <div className="max-w-xl">
          <PasswordForm
            onCancel={() => setOpen(false)}
            onSuccess={() => {
              setOpen(false);
              setChanged(true);
            }}
          />
        </div>
      ) : (
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <div className="flex items-start gap-3">
              <span className="grid size-9 shrink-0 place-items-center rounded-full bg-accent-soft text-accent-text">
                <Lock className="size-4" aria-hidden />
              </span>
              <p className="text-sm text-muted sm:pt-2">{t.settings.passwordProtected}</p>
            </div>
            {changed ? (
              <p role="status" className="mt-1.5 flex items-center gap-1.5 pl-12 text-sm font-medium text-brand-700 dark:text-brand-300">
                <CircleCheck className="size-4" aria-hidden />
                {t.settings.passwordChanged}
              </p>
            ) : null}
          </div>
          <Button
            variant="secondary"
            onClick={() => {
              setChanged(false);
              setOpen(true);
            }}
            className="w-full sm:w-auto"
          >
            <KeyRound className="size-4" aria-hidden />
            {t.auth.changePassword}
          </Button>
        </div>
      )}
    </SettingsSection>
  );
}
