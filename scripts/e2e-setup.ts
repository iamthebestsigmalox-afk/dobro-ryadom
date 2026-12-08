/**
 * Подготовка E2E-проверки смены пароля.
 *
 * Создаёт временного пользователя и recovery-ссылку (token_hash).
 * Печатает JSON, который использует браузерный сценарий.
 *
 * Запуск: npx tsx scripts/e2e-setup.ts
 * Очистка: npx tsx scripts/e2e-cleanup.ts <email>
 */
import dotenv from "dotenv";
import { createClient } from "@supabase/supabase-js";

dotenv.config({ path: ".env.local" });

const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";

if (!url || !serviceKey) {
  console.error("Не заданы NEXT_PUBLIC_SUPABASE_URL или SUPABASE_SERVICE_ROLE_KEY");
  process.exit(1);
}

const admin = createClient(url, serviceKey, {
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
});

async function main() {
  const stamp = Date.now();
  const email = `e2e-password-${stamp}@example.com`;
  const password = "e2e-pass-1";
  const newPassword = "e2e-pass-2";

  const { data: created, error: createError } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });
  if (createError || !created.user) throw new Error(`createUser: ${createError?.message}`);

  const { data: link, error: linkError } = await admin.auth.admin.generateLink({
    type: "recovery",
    email,
  });
  if (linkError || !link.properties?.hashed_token) {
    throw new Error(`generateLink: ${linkError?.message}`);
  }

  console.log(
    JSON.stringify(
      {
        userId: created.user.id,
        email,
        password,
        newPassword,
        hashedToken: link.properties.hashed_token,
      },
      null,
      2,
    ),
  );
}

main().catch((error) => {
  console.error("SETUP ERROR:", error);
  process.exit(1);
});
