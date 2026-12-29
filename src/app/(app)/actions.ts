"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { suggestGroup, type Group } from "@/lib/club";

const IMAGE_KINDS = ["imagen_redes", "imagen_web", "imagen_prensa"] as const;
const go = (path: string, key: string, msg: string) => redirect(`${path}${path.includes("?") ? "&" : "?"}${key}=${encodeURIComponent(msg)}`);

async function session() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub as string | undefined;
  if (!userId) redirect("/entrar");
  return { supabase, userId };
}

// ---------- Familia ----------

export async function addMember(formData: FormData) {
  const { supabase, userId } = await session();
  const first = String(formData.get("first_name") ?? "").trim();
  const last = String(formData.get("last_name") ?? "").trim();
  const birth = String(formData.get("birth_date") ?? "") || null;
  const athlete = formData.get("athlete") === "on";
  let groupId = String(formData.get("group_id") ?? "") || null;
  if (!first) go("/familia", "error", "Pon al menos el nombre.");
  if (formData.get("privacy") !== "on") go("/familia", "error", "Hay que aceptar la política de privacidad en su nombre.");

  const { data: fam } = await supabase.from("family_members").select("family_id").eq("user_id", userId).limit(1).maybeSingle();
  if (!fam) go("/familia", "error", "No encontramos tu familia.");
  if (athlete && !groupId) {
    const { data: groups } = await supabase.from("groups").select("*").returns<Group[]>();
    groupId = suggestGroup(groups ?? [], birth)?.id ?? null;
  }

  const { data: person, error } = await supabase
    .from("people")
    .insert({ family_id: fam!.family_id, first_name: first, last_name: last, birth_date: birth, is_athlete: athlete, group_id: athlete ? groupId : null })
    .select("id")
    .single();
  if (error || !person) go("/familia", "error", "No se ha podido añadir. Revisa los datos.");

  await supabase.from("consents").insert([
    { person_id: person!.id, kind: "privacidad", granted: true, given_by: userId },
    ...IMAGE_KINDS.map((k) => ({ person_id: person!.id, kind: k, granted: formData.get("imagen") === "on", given_by: userId })),
  ]);
  revalidatePath("/", "layout");
  go("/familia", "ok", `${first} ya está en tu familia.`);
}

export async function saveConsents(formData: FormData) {
  const { supabase, userId } = await session();
  const personId = String(formData.get("person_id"));
  const { data: current } = await supabase.from("current_consents").select("kind, granted").eq("person_id", personId);
  const now = Object.fromEntries((current ?? []).map((c) => [c.kind, c.granted]));
  const changes = IMAGE_KINDS.map((k) => ({ kind: k, granted: formData.get("imagen") === "on" })).filter(
    (c) => now[c.kind] !== c.granted,
  );
  if (changes.length) {
    const { error } = await supabase
      .from("consents")
      .insert(changes.map((c) => ({ person_id: personId, kind: c.kind, granted: c.granted, given_by: userId })));
    if (error) go("/familia", "error", "No tienes permiso para cambiar estas autorizaciones.");
  }
  revalidatePath("/familia");
  go("/familia", "ok", changes.length ? "Autorizaciones guardadas." : "No había cambios.");
}

export async function createInvite() {
  const { supabase, userId } = await session();
  const { data: fam } = await supabase.from("family_members").select("family_id").eq("user_id", userId).limit(1).maybeSingle();
  if (!fam) go("/familia", "error", "No encontramos tu familia.");
  const { data, error } = await supabase.from("family_invites").insert({ family_id: fam!.family_id }).select("code").single();
  if (error || !data) go("/familia", "error", "No se ha podido crear el código.");
  redirect(`/familia?codigo=${data!.code}`);
}

// ---------- Eventos ----------

export async function toggleRegistration(formData: FormData) {
  const { supabase } = await session();
  const eventId = String(formData.get("event_id"));
  const personId = String(formData.get("person_id"));
  const on = formData.get("on") === "1";
  const { error } = on
    ? await supabase.from("registrations").insert({ event_id: eventId, person_id: personId })
    : await supabase.from("registrations").delete().eq("event_id", eventId).eq("person_id", personId);
  if (error) go("/eventos", "error", "No se ha podido guardar. Puede que la inscripción esté cerrada.");
  revalidatePath("/eventos");
  revalidatePath("/");
  redirect("/eventos");
}

// ---------- Junta ----------

export async function sendNotice(formData: FormData) {
  const { supabase, userId } = await session();
  const title = String(formData.get("title") ?? "").trim();
  const body = String(formData.get("body") ?? "").trim();
  const target = String(formData.get("target") ?? "todos");
  if (!title || !body) go("/junta", "error", "El aviso necesita título y mensaje.");
  const row: Record<string, unknown> =
    target === "todos"
      ? { title, body, audience: "todos", created_by: userId }
      : { title, body, audience: "grupos", group_ids: target.split(","), created_by: userId };
  const { error } = await supabase.from("notices").insert(row);
  if (error) go("/junta", "error", "No tienes permiso para enviar este aviso.");
  revalidatePath("/", "layout");
  go("/junta", "ok", "Aviso enviado.");
}

export async function generateSessions(formData: FormData) {
  const { supabase } = await session();
  const from = String(formData.get("from"));
  const to = String(formData.get("to"));
  const { data, error } = await supabase.rpc("generate_sessions", { p_from: from, p_to: to });
  if (error) go("/junta", "error", "No se han podido generar los entrenos.");
  revalidatePath("/", "layout");
  go("/junta", "ok", `${data ?? 0} entrenos creados.`);
}

export async function createEvent(formData: FormData) {
  const { supabase, userId } = await session();
  const kind = String(formData.get("kind"));
  const title = String(formData.get("title") ?? "").trim();
  const date = String(formData.get("date"));
  const time = String(formData.get("time") || "09:00");
  const closes = String(formData.get("closes") ?? "");
  if (!title || !date) go("/junta", "error", "El evento necesita título y fecha.");
  const { error } = await supabase.from("events").insert({
    kind,
    title,
    starts_at: madridLocalToISO(date, time),
    place: String(formData.get("place") ?? "").trim() || null,
    level: String(formData.get("level") ?? "") || null,
    description: String(formData.get("description") ?? "").trim() || null,
    registration_open: kind === "evento" ? formData.get("registration_open") === "on" : false,
    registration_closes_at: closes ? madridLocalToISO(closes, "23:59") : null,
    allow_volunteers: formData.get("allow_volunteers") === "on",
    created_by: userId,
  });
  if (error) go("/junta", "error", "No tienes permiso para crear eventos.");
  revalidatePath("/", "layout");
  go("/junta", "ok", "Evento creado.");
}

function madridLocalToISO(date: string, time: string) {
  // Prueba con +01:00 (invierno) y corrige si en esa fecha Madrid está en +02:00 (verano)
  const winter = new Date(`${date}T${time}:00+01:00`);
  const offset = new Intl.DateTimeFormat("en-US", { timeZone: "Europe/Madrid", timeZoneName: "shortOffset" })
    .formatToParts(winter)
    .find((p) => p.type === "timeZoneName")?.value;
  return offset === "GMT+2" ? new Date(`${date}T${time}:00+02:00`).toISOString() : winter.toISOString();
}
