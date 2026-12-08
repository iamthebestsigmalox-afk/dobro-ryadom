/**
 * Удаление временного пользователя после E2E-проверки.
 *
 * Запуск: npx tsx scripts/e2e-cleanup.ts <email>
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
  const email = process.argv[2];
  if (!email) throw new Error("Укажите email пользователя");

  const { data, error } = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 });
  if (error) throw new Error(`listUsers: ${error.message}`);

  const user = data.users.find((u) => u.email === email);
  if (!user) {
    console.log(`Пользователь ${email} не найден`);
    return;
  }

  const { error: deleteError } = await admin.auth.admin.deleteUser(user.id);
  if (deleteError) throw new Error(`deleteUser: ${deleteError.message}`);
  console.log(`Удалён ${email} (${user.id})`);
}

main().catch((error) => {
  console.error("CLEANUP ERROR:", error);
  process.exit(1);
});
