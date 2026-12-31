"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getContext } from "@/lib/club";
import { BOARD_PERMISSIONS } from "@/lib/permissions";

const back = (key: "ok" | "error", msg: string): never => redirect(`/junta/equipo?${key}=${encodeURIComponent(msg)}`);

// Da o quita los papeles de entrenador y de junta. El de presidencia no se toca nunca desde aquí.
// Además de esta comprobación, la base de datos solo deja cambiarlos a presidencia.
export async function saveRoles(formData: FormData) {
  const { supabase, isPresident, groups } = await getContext();
  if (!isPresident) redirect("/");

  const target = String(formData.get("user_id") ?? "");
  const { data: person } = await supabase.from("people").select("first_name").eq("user_id", target).maybeSingle();
  if (!person) return back("error", "Esa persona ya no tiene cuenta en la app.");

  const coach = formData.get("coach") === "on";
  const board = formData.get("board") === "on";
  const groupIds = coach ? groups.map((g) => g.id).filter((id) => formData.getAll("group").includes(id)) : [];
  const perms = board ? BOARD_PERMISSIONS.map((p) => p.id).filter((id) => formData.getAll("perm").includes(id)) : [];
  if (coach && !groupIds.length) return back("error", `Elige al menos un grupo para ${person.first_name}.`);

  // Primero se quita lo que sobra y después se añade: si algo falla a medias, nunca quedan permisos de más
  const dropGroups = supabase.from("coach_groups").delete().eq("user_id", target);
  const dropPerms = supabase.from("board_permissions").delete().eq("user_id", target);
  const removals = [
    groupIds.length ? dropGroups.not("group_id", "in", `(${groupIds.join(",")})`) : dropGroups,
    perms.length ? dropPerms.not("permission", "in", `(${perms.join(",")})`) : dropPerms,
  ];
  if (!coach) removals.push(supabase.from("user_roles").delete().eq("user_id", target).eq("role", "entrenador"));
  if (!board) removals.push(supabase.from("user_roles").delete().eq("user_id", target).eq("role", "junta"));
  const removed = await Promise.all(removals);

  const roles = [...(coach ? ["entrenador"] : []), ...(board ? ["junta"] : [])].map((role) => ({ user_id: target, role }));
  const ignore = { ignoreDuplicates: true };
  const added = await Promise.all([
    ...(roles.length ? [supabase.from("user_roles").upsert(roles, ignore)] : []),
    ...(groupIds.length ? [supabase.from("coach_groups").upsert(groupIds.map((group_id) => ({ user_id: target, group_id })), ignore)] : []),
    ...(perms.length ? [supabase.from("board_permissions").upsert(perms.map((permission) => ({ user_id: target, permission })), ignore)] : []),
  ]);

  revalidatePath("/", "layout");
  if ([...removed, ...added].some((r) => r.error)) return back("error", "No se ha podido guardar del todo. Revisa los datos y vuelve a guardar.");
  back("ok", `Cambios de ${person.first_name} guardados.`);
}
