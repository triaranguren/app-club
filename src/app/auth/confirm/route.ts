import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";

// Enlace de los emails de confirmación y de recuperación de contraseña
export async function GET(request: NextRequest) {
  const url = request.nextUrl;
  const next = url.searchParams.get("next");
  const safeNext = next && next.startsWith("/") && !next.startsWith("//") ? next : "/";
  const supabase = await createClient();

  const code = url.searchParams.get("code");
  const tokenHash = url.searchParams.get("token_hash");
  const type = url.searchParams.get("type") as EmailOtpType | null;

  let ok = false;
  let confirmedElsewhere = false;
  if (code) {
    ok = !(await supabase.auth.exchangeCodeForSession(code)).error;
    // Si llega un "code", Supabase ya ha confirmado el email. Si no se puede abrir
    // la sesión es porque el enlace se ha abierto en otro navegador o móvil:
    // el email está confirmado igualmente, solo hay que entrar con la contraseña.
    confirmedElsewhere = !ok;
  } else if (tokenHash && type) {
    ok = !(await supabase.auth.verifyOtp({ token_hash: tokenHash, type })).error;
  }

  const dest = url.clone();
  dest.search = "";
  if (ok) {
    dest.pathname = safeNext;
  } else if (confirmedElsewhere && safeNext.startsWith("/auth/nueva-contrasena")) {
    dest.pathname = "/recuperar";
    dest.searchParams.set("error", "Abre el enlace en el mismo navegador o móvil donde pediste cambiar la contraseña.");
  } else if (confirmedElsewhere) {
    dest.pathname = "/entrar";
    dest.searchParams.set("ok", "Tu email está confirmado. Entra con tu email y tu contraseña.");
  } else {
    dest.pathname = "/entrar";
    dest.searchParams.set("error", "El enlace no es válido o ha caducado. Pide uno nuevo.");
  }
  return NextResponse.redirect(dest);
}
