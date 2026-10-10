import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import type { Organization, Profile, UserRole } from "@/lib/types";

export type SessionUser = {
  id: string;
  email: string;
  profile: Profile;
  org: Organization | null;
};

// Текущий пользователь (проверка JWT на сервере Supabase), один запрос на рендер
export const getSessionUser = cache(async (): Promise<SessionUser | null> => {
  if (!isSupabaseConfigured) return null;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const [{ data: profile }, { data: org }] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", user.id).maybeSingle(),
    supabase.from("organizations").select("*").eq("owner_id", user.id).maybeSingle(),
  ]);
  if (!profile) return null;

  return { id: user.id, email: user.email ?? "", profile, org: org ?? null };
});

export async function requireUser(nextPath = "/dashboard"): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(nextPath)}`);
  return user;
}

export async function requireRole(roles: UserRole[], nextPath = "/dashboard"): Promise<SessionUser> {
  const user = await requireUser(nextPath);
  if (!roles.includes(user.profile.role)) redirect(dashboardPath(user.profile.role));
  return user;
}

export function dashboardPath(role: UserRole): string {
  switch (role) {
    case "donor":
      return "/dashboard/store";
    case "recipient":
      return "/dashboard/recipient";
    case "volunteer":
      return "/dashboard/volunteer";
    case "admin":
      return "/admin";
  }
}
