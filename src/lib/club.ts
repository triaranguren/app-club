import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type Person = {
  id: string;
  family_id: string;
  user_id: string | null;
  first_name: string;
  last_name: string;
  birth_date: string | null;
  is_athlete: boolean;
  group_id: string | null;
  phone: string | null;
  email: string | null;
};
export type Group = {
  id: string;
  slug: string;
  name: string;
  section: string;
  sort: number;
  birth_year_from: number | null;
  birth_year_to: number | null;
};

export const PERSON_COLS =
  "id, family_id, user_id, first_name, last_name, birth_date, is_athlete, group_id, phone, email";

// Colores de cada persona en chips (tú en azul, los demás alternando)
const PALETTE = [
  { bg: "bg-blue-light", fg: "text-blue-dark" },
  { bg: "bg-orange-light", fg: "text-orange-dark" },
  { bg: "bg-teal-light", fg: "text-teal-dark" },
  { bg: "bg-green-light", fg: "text-green-dark" },
];
export const colorFor = (i: number) => PALETTE[i % PALETTE.length];

// Contexto de la persona que usa la app: quién es, su familia, sus roles.
// Si aún no ha completado el alta, la manda a /bienvenida.
const loadContext = cache(async () => {
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims?.sub as string | undefined;
  if (!userId) redirect("/entrar");

  const [{ data: me }, { data: memberships }, { data: roles }, { data: groups }] = await Promise.all([
    supabase.from("people").select(PERSON_COLS).eq("user_id", userId).maybeSingle<Person>(),
    supabase.from("family_members").select("family_id").eq("user_id", userId),
    supabase.from("user_roles").select("role").eq("user_id", userId),
    supabase.from("groups").select("id, slug, name, section, sort, birth_year_from, birth_year_to").order("sort").returns<Group[]>(),
  ]);


  const familyIds = (memberships ?? []).map((m) => m.family_id as string);
  let family: Person[] = me ? [me] : [];
  if (familyIds.length) {
    const { data } = await supabase
      .from("people")
      .select(PERSON_COLS)
      .in("family_id", familyIds)
      .order("created_at")
      .returns<Person[]>();
    family = data ?? family;
    // La persona que usa la app, siempre la primera
    family = [...family.filter((p) => p.user_id === userId), ...family.filter((p) => p.user_id !== userId)];
  }

  const roleList = (roles ?? []).map((r) => r.role as string);
  return {
    supabase,
    userId,
    me: me ?? null,
    family,
    familyIds,
    groups: groups ?? [],
    isPresident: roleList.includes("presidente"),
    isBoard: roleList.includes("presidente") || roleList.includes("junta"),
    isCoach: roleList.includes("entrenador"),
  };
});

export async function getContext({ requireProfile = true } = {}) {
  const ctx = await loadContext();
  if (!ctx.me && requireProfile) redirect("/bienvenida");
  return ctx;
}

// Grupo que le corresponde a alguien por su año de nacimiento
export function suggestGroup(groups: Group[], birth: string | null) {
  if (!birth) return null;
  const y = Number(birth.slice(0, 4));
  return groups.find((g) => g.birth_year_from && g.birth_year_to && y >= g.birth_year_from && y <= g.birth_year_to) ?? null;
}

export function personLabel(p: Person, userId: string) {
  return p.user_id === userId ? "Tú" : p.first_name;
}
