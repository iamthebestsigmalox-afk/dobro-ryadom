import { createHmac, timingSafeEqual } from "node:crypto";

// Время жизни маркера recovery-сессии. Его достаточно, чтобы пользователь
// успел задать новый пароль, но не больше.
export const RECOVERY_COOKIE_TTL_MS = 15 * 60 * 1000;

// Доменное разделение: не используем service_role-ключ напрямую как HMAC-ключ.
function recoveryKey(secret: string): Buffer {
  return createHmac("sha256", secret).update("dobro-ryadom:recovery-cookie:v1").digest();
}

// Подписанный маркер: "<user_id>.<expires_at>.<hmac>".
// Подпись не даёт подделать маркер без серверного секрета.
export function createRecoveryToken(
  userId: string,
  secret: string,
  now = Date.now(),
): { value: string; expiresAt: number } {
  const expiresAt = now + RECOVERY_COOKIE_TTL_MS;
  const payload = `${userId}.${expiresAt}`;
  const signature = createHmac("sha256", recoveryKey(secret)).update(payload).digest("base64url");
  return { value: `${payload}.${signature}`, expiresAt };
}

export function verifyRecoveryToken(
  userId: string,
  raw: string | undefined | null,
  secret: string,
  now = Date.now(),
): boolean {
  if (!raw) return false;

  const parts = raw.split(".");
  if (parts.length !== 3) return false;

  const [cookieUserId, expiresRaw, signature] = parts;
  if (cookieUserId !== userId) return false;

  const expiresAt = Number(expiresRaw);
  if (!Number.isFinite(expiresAt) || expiresAt <= now) return false;

  const expected = createHmac("sha256", recoveryKey(secret))
    .update(`${cookieUserId}.${expiresRaw}`)
    .digest("base64url");

  const actualBuffer = Buffer.from(signature);
  const expectedBuffer = Buffer.from(expected);
  if (actualBuffer.length !== expectedBuffer.length) return false;

  return timingSafeEqual(actualBuffer, expectedBuffer);
}
