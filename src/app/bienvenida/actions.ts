"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

const IMAGE_KINDS = ["imagen_redes", "imagen_web", "imagen_prensa"] as const;

export async function createFamily(formData: FormData) {
  const supabase = await createClient();
  const first = String(formData.get("first_name") ?? "").trim();
  const last = String(formData.get("last_name") ?? "").trim();
  const birth = String(formData.get("birth_date") ?? "") || null;
  const phone = String(formData.get("phone") ?? "").trim() || null;
  const athlete = formData.get("athlete") === "si";
  if (!first || !last) redirect("/bienvenida?error=" + encodeURIComponent("Pon tu nombre y apellidos."));
  if (formData.get("privacy") !== "on")
    redirect("/bienvenida?error=" + encodeURIComponent("Para continuar hay que aceptar la política de privacidad."));

  const { data: adultos } = await supabase.from("groups").select("id").eq("slug", "adultos").maybeSingle();
  const { data: personId, error } = await supabase.rpc("create_my_family", {
    p_first_name: first,
    p_last_name: last,
    p_birth_date: birth,
    p_phone: phone,
    p_is_athlete: athlete,
    p_group_id: athlete ? (adultos?.id ?? null) : null,
  });
  if (error || !personId) redirect("/bienvenida?error=" + encodeURIComponent("No se ha podido crear el perfil. Inténtalo de nuevo."));

  const consents = [
    { person_id: personId, kind: "privacidad", granted: true },
    ...IMAGE_KINDS.map((k) => ({ person_id: personId, kind: k, granted: formData.get("imagen") === "on" })),
  ];
  const { data: claims } = await supabase.auth.getClaims();
  await supabase.from("consents").insert(consents.map((c) => ({ ...c, given_by: claims?.claims?.sub })));
  redirect("/familia?nuevo=1");
}

export async function joinFamily(formData: FormData) {
  const supabase = await createClient();
  const code = String(formData.get("code") ?? "").trim();
  const first = String(formData.get("first_name") ?? "").trim();
  const last = String(formData.get("last_name") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim() || null;
  if (formData.get("privacy") !== "on")
    redirect("/bienvenida?modo=codigo&error=" + encodeURIComponent("Para continuar hay que aceptar la política de privacidad."));
  const { error } = await supabase.rpc("join_family", {
    p_code: code,
    p_first_name: first,
    p_last_name: last,
    p_phone: phone,
  });
  if (error) redirect("/bienvenida?modo=codigo&error=" + encodeURIComponent("El código no es válido o ha caducado."));
  redirect("/familia");
}
