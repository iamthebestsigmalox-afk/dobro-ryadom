/**
 * Снимает кулдаун смены пароля у временного пользователя для E2E-проверки.
 *
 * Запуск: npx tsx scripts/e2e-clear-cooldown.ts <userId>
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
  const userId = process.argv[2];
  if (!userId) throw new Error("Укажите userId");

  const { error, count } = await admin
    .from("password_change_cooldowns")
    .delete({ count: "exact" })
    .eq("user_id", userId);
  if (error) throw new Error(`delete: ${error.message}`);
  console.log(`Удалено строк кулдауна: ${count ?? 0}`);
}

main().catch((error) => {
  console.error("CLEAR ERROR:", error);
  process.exit(1);
});
