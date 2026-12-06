// Supabase кладёт методы аутентификации сессии в claim `amr`.
// Формат может быть как строковым (RFC-8176), так и подробным:
//   ["password"] или [{ method: "recovery", timestamp: 123 }].
// Для reset-режима нужна именно recovery-сессия, а не обычный вход.
export function hasRecoveryAmr(amr: unknown): boolean {
  if (!Array.isArray(amr)) return false;

  return amr.some((entry) => {
    if (typeof entry === "string") return entry === "recovery";
    if (entry && typeof entry === "object" && "method" in entry) {
      return (entry as { method?: unknown }).method === "recovery";
    }
    return false;
  });
}
