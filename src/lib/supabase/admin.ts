import "server-only";
import { createClient } from "@supabase/supabase-js";
import { SUPABASE_URL } from "./config";

// Серверный клиент с ключом service_role. Используется только для операций,
// которые не должны быть доступны обычному пользователю (например, кулдаун
// смены пароля). Ключ читается из переменной без префикса NEXT_PUBLIC_,
// поэтому в клиентский бандл не попадает.
export function createAdminClient() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!SUPABASE_URL || !key) {
    throw new Error("Supabase service role is not configured");
  }

  return createClient(SUPABASE_URL, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}
