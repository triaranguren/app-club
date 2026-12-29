import type { SupabaseClient } from "@supabase/supabase-js";
import { colorFor, personLabel, type Group, type Person } from "./club";
import type { SessionView } from "@/components/SessionRow";

type Row = Omit<SessionView, "groupName" | "who"> & { group_id: string };

// Entrenos de los grupos de la familia entre dos instantes, con quién va a cada uno
export async function familySessions(
  supabase: SupabaseClient,
  family: Person[],
  groups: Group[],
  userId: string,
  from: string,
  to: string,
  onlyPersonId?: string,
): Promise<SessionView[]> {
  const people = family.filter((p) => p.is_athlete && p.group_id && (!onlyPersonId || p.id === onlyPersonId));
  const groupIds = [...new Set(people.map((p) => p.group_id as string))];
  if (!groupIds.length) return [];
  const { data } = await supabase
    .from("sessions")
    .select("id, group_id, starts_at, ends_at, discipline, place, status, note")
    .in("group_id", groupIds)
    .gte("starts_at", from)
    .lt("starts_at", to)
    .order("starts_at")
    .returns<Row[]>();
  return (data ?? []).map((s) => ({
    ...s,
    groupName: groups.find((g) => g.id === s.group_id)?.name ?? "",
    who: people
      .filter((p) => p.group_id === s.group_id)
      .map((p) => ({ label: personLabel(p, userId), ...colorFor(family.indexOf(p)) })),
  }));
}
