"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

function spanish(msg: string) {
  if (/invalid login credentials/i.test(msg)) return "El email o la contraseña no son correctos.";
  if (/email not confirmed/i.test(msg)) return "Todavía no has confirmado tu email. Revisa tu correo.";
  if (/already registered/i.test(msg)) return "Ese email ya tiene cuenta. Prueba a entrar o a recuperar la contraseña.";
  if (/password should be at least/i.test(msg)) return "La contraseña debe tener al menos 8 caracteres.";
  if (/rate limit/i.test(msg)) return "Demasiados intentos. Espera unos minutos y vuelve a probar.";
  return "Algo ha fallado. Inténtalo de nuevo en un momento.";
}

async function origin() {
  const h = await headers();
  return h.get("origin") ?? `https://${h.get("host")}`;
}

const back = (path: string, key: string, value: string) => redirect(`${path}?${key}=${encodeURIComponent(value)}`);

export async function signIn(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) back("/entrar", "error", spanish(error.message));
  redirect("/");
}

export async function signUp(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const password2 = String(formData.get("password2") ?? "");
  if (password.length < 8) back("/registro", "error", "La contraseña debe tener al menos 8 caracteres.");
  if (password !== password2) back("/registro", "error", "Las dos contraseñas no coinciden.");
  const supabase = await createClient();
  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: { emailRedirectTo: `${await origin()}/auth/confirm?next=/bienvenida` },
  });
  if (error) back("/registro", "error", spanish(error.message));
  redirect("/registro?ok=1");
}

export async function requestReset(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim();
  const supabase = await createClient();
  await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${await origin()}/auth/confirm?next=/auth/nueva-contrasena`,
  });
  // Siempre el mismo mensaje, exista o no la cuenta
  redirect("/recuperar?ok=1");
}

export async function updatePassword(formData: FormData) {
  const password = String(formData.get("password") ?? "");
  const password2 = String(formData.get("password2") ?? "");
  if (password.length < 8) back("/auth/nueva-contrasena", "error", "La contraseña debe tener al menos 8 caracteres.");
  if (password !== password2) back("/auth/nueva-contrasena", "error", "Las dos contraseñas no coinciden.");
  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password });
  if (error) back("/auth/nueva-contrasena", "error", spanish(error.message));
  redirect("/?ok=contrasena");
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/entrar");
}
