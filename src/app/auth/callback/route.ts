import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { hasRecoveryAmr } from "@/lib/auth-recovery";
import { createRecoveryCookie } from "@/lib/recovery-cookie";

// Обмен кода из письма (подтверждение e-mail, сброс пароля) на сессию
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const nextParam = searchParams.get("next") ?? "/dashboard";
  const next = nextParam.startsWith("/") && !nextParam.startsWith("//") ? nextParam : "/dashboard";

  if (code) {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      const response = NextResponse.redirect(`${origin}${next}`);

      // PKCE-flow: проверяем amr серверной сессии. Маркер ставим только
      // если сессия действительно выдана по recovery-ссылке, а не обычным входом.
      const userId = data.user?.id;
      if (userId && data.session) {
        const { data: claimsData } = await supabase.auth.getClaims(data.session.access_token);
        if (hasRecoveryAmr(claimsData?.claims?.amr)) {
          const recovery = createRecoveryCookie(userId);
          response.cookies.set(recovery.name, recovery.value, recovery.options);
        }
      }

      return response;
    }
  }
  return NextResponse.redirect(`${origin}/login?error=link`);
}
