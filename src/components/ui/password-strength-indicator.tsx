"use client";

import { useI18n } from "@/lib/i18n/client";

/**
 * Индикатор силы пароля.
 * Минимальная длина — 4 символа. Буквы, цифры и спецсимволы не обязательны:
 * они лишь повышают оценку надёжности. Слабый пароль не блокирует отправку,
 * если его длина не меньше 4 символов.
 */
export function PasswordStrengthIndicator({
  password,
  showRequirements = true,
}: {
  password: string;
  showRequirements?: boolean;
}) {
  const { t } = useI18n();
  const labels = t.passwordStrength;

  const length = password.length;
  const minLength = length >= 4;
  const hasLetter = /[A-Za-zА-Яа-яЁё]/.test(password);
  const hasDigit = /\d/.test(password);

  const strength: "weak" | "medium" | "strong" =
    length >= 8 ? "strong" : length >= 4 ? "medium" : "weak";

  const strengthColor =
    strength === "strong" ? "bg-accent" : strength === "medium" ? "bg-warning" : "bg-muted";

  const strengthText =
    strength === "strong" ? labels.strong : strength === "medium" ? labels.medium : labels.weak;

  return (
    <div className="space-y-2">
      <div className="h-2 overflow-hidden rounded-full bg-bg-subtle">
        <div
          className={`h-full rounded-full transition-colors duration-300 ${strengthColor}`}
          style={{ width: strength === "strong" ? "100%" : strength === "medium" ? "60%" : "30%" }}
        />
      </div>

      <div className="text-xs text-fg-muted">{strengthText}</div>

      {showRequirements ? (
        <div className="grid grid-cols-2 gap-1 text-xs">
          <Requirement met={minLength} label={labels.minLength} />
          <Requirement met={hasLetter} label={labels.letter} />
          <Requirement met={hasDigit} label={labels.digit} />
        </div>
      ) : null}
    </div>
  );
}

function Requirement({ met, label }: { met: boolean; label: string }) {
  const className = met ? "flex items-center gap-1 text-fg" : "flex items-center gap-1 text-muted";
  const iconClassName = met ? "h-3 w-3 text-fg" : "h-3 w-3 text-muted";

  return (
    <div className={className}>
      <svg className={iconClassName} fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
      </svg>
      {label}
    </div>
  );
}
