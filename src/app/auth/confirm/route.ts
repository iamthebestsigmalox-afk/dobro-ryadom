import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createRecoveryCookie } from "@/lib/recovery-cookie";

// Подтверждение по token_hash (шаблон письма Supabase: {{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email)
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const nextParam = searchParams.get("next") ?? (type === "recovery" ? "/reset-password" : "/dashboard");
  const next = nextParam.startsWith("/") && !nextParam.startsWith("//") ? nextParam : "/dashboard";

  if (tokenHash && type) {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
    if (!error) {
      const response = NextResponse.redirect(`${origin}${next}`);

      // token_hash-flow не выставляет amr=recovery, поэтому маркер ставим
      // по проверенному типу ссылки recovery.
      if (type === "recovery" && data.user) {
        const recovery = createRecoveryCookie(data.user.id);
        response.cookies.set(recovery.name, recovery.value, recovery.options);
      }

      return response;
    }
  }
  return NextResponse.redirect(`${origin}/login?error=link`);
}
