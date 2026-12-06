import "server-only";
import { cookies } from "next/headers";
import { createRecoveryToken, verifyRecoveryToken } from "./recovery-token";

export const RECOVERY_COOKIE_NAME = "dr_recovery";

function secret(): string {
  const value = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!value) throw new Error("SUPABASE_SERVICE_ROLE_KEY is not configured");
  return value;
}

// Маркер ставится только после успешной проверки recovery-ссылки
// (в /auth/callback или /auth/confirm). Обычный вход его не получает.
export function createRecoveryCookie(userId: string) {
  const token = createRecoveryToken(userId, secret());
  return {
    name: RECOVERY_COOKIE_NAME,
    value: token.value,
    options: {
      httpOnly: true,
      sameSite: "lax" as const,
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: Math.max(1, Math.floor((token.expiresAt - Date.now()) / 1000)),
    },
  };
}

export async function hasRecoveryCookie(userId: string): Promise<boolean> {
  const store = await cookies();
  return verifyRecoveryToken(userId, store.get(RECOVERY_COOKIE_NAME)?.value, secret());
}

export async function clearRecoveryCookie(): Promise<void> {
  const store = await cookies();
  store.delete(RECOVERY_COOKIE_NAME);
}
