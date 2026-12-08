/**
 * Проверка паролей временного пользователя после E2E-сценария.
 *
 * Запуск: npx tsx scripts/e2e-check-passwords.ts <email> <expectedPassword>
 */
import dotenv from "dotenv";
import { createClient } from "@supabase/supabase-js";

dotenv.config({ path: ".env.local" });

const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

if (!url || !anonKey) {
  console.error("Не заданы NEXT_PUBLIC_SUPABASE_URL или NEXT_PUBLIC_SUPABASE_ANON_KEY");
  process.exit(1);
}

const candidates = [
  { label: "исходный пароль", password: "e2e-pass-1" },
  { label: "пароль из отклонённого reset", password: "hacked-pass-1" },
  { label: "пароль, заданный по recovery-ссылке", password: "e2e-pass-2" },
];

async function main() {
  const email = process.argv[2];
  if (!email) throw new Error("Укажите email");

  let failed = false;
  for (const candidate of candidates) {
    const client = createClient(url, anonKey, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    });
    const { data, error } = await client.auth.signInWithPassword({
      email,
      password: candidate.password,
    });
    const ok = Boolean(data.session) && !error;
    console.log(`${ok ? "PASS" : "INFO"}  ${candidate.label}: ${ok ? "вход разрешён" : `вход отклонён (${error?.message})`}`);
    if (candidate.label === "пароль, заданный по recovery-ссылке" && !ok) failed = true;
    if (candidate.label !== "пароль, заданный по recovery-ссылке" && ok) failed = true;
  }

  if (failed) {
    console.error("ИТОГ: неверное поведение паролей");
    process.exit(1);
  }
  console.log("ИТОГ: работает только новый пароль");
}

main().catch((error) => {
  console.error("CHECK ERROR:", error);
  process.exit(1);
});
