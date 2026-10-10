import { dashboardPath, getSessionUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { HeaderClient, type HeaderUser } from "./header-client";

export async function Header() {
  const session = await getSessionUser();
  let unread = 0;
  let user: HeaderUser = null;

  if (session) {
    const supabase = await createClient();
    const { count } = await supabase
      .from("notifications")
      .select("id", { count: "exact", head: true })
      .eq("user_id", session.id)
      .is("read_at", null);
    unread = count ?? 0;
    user = {
      name: session.profile.full_name,
      email: session.email,
      role: session.profile.role,
      dashboard: dashboardPath(session.profile.role),
    };
  }

  return <HeaderClient user={user} unread={unread} />;
}
