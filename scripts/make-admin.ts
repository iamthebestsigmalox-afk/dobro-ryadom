/**
 * Назначить существующего пользователя администратором:
 *   npm run make-admin -- user@example.com
 * Требует SUPABASE_SERVICE_ROLE_KEY (только для запуска на сервере/локально).
 */
import { config } from "dotenv";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "../src/lib/supabase/database.types";

config({ path: ".env.local", quiet: true });
config({ quiet: true });

async function main() {
  const email = process.argv[2]?.trim().toLowerCase();
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!email || !url || !key) {
    console.error("Использование: npm run make-admin -- user@example.com (нужны NEXT_PUBLIC_SUPABASE_URL и SUPABASE_SERVICE_ROLE_KEY)");
    process.exit(1);
  }
  const supabase = createClient<Database>(url, key, { auth: { persistSession: false } });
  const { data, error } = await supabase.from("profiles").update({ role: "admin" }).eq("email", email).select("id, email");
  if (error) throw error;
  if (!data?.length) {
    console.error(`Пользователь ${email} не найден. Сначала зарегистрируйтесь на сайте.`);
    process.exit(1);
  }
  console.log(`✓ ${email} теперь администратор`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
