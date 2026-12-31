import Link from "next/link";
import { redirect } from "next/navigation";
import { Notice } from "@/components/Brand";
import { ChevronLeft } from "@/components/Icons";
import { PageBody, PageHeader } from "@/components/Page";
import { SubmitButton } from "@/components/SubmitButton";
import { getContext, type Group } from "@/lib/club";
import { ageOn } from "@/lib/dates";
import { BOARD_PERMISSIONS } from "@/lib/permissions";
import { saveRoles } from "./actions";

export const metadata = { title: "Entrenadores y junta" };

type Account = {
  user_id: string;
  first_name: string;
  last_name: string;
  email: string | null;
  birth_date: string | null;
  roles: string[];
  groupIds: string[];
  perms: string[];
};

const plain = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

export default async function EquipoPage({ searchParams }: PageProps<"/junta/equipo">) {
  const { supabase, isPresident, groups } = await getContext();
  if (!isPresident) redirect("/");
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim() : "";

  const [{ data: people }, { data: roles }, { data: coachGroups }, { data: perms }] = await Promise.all([
    supabase
      .from("people")
      .select("user_id, first_name, last_name, email, birth_date")
      .not("user_id", "is", null)
      .order("first_name")
      .returns<Pick<Account, "user_id" | "first_name" | "last_name" | "email" | "birth_date">[]>(),
    supabase.from("user_roles").select("user_id, role").returns<{ user_id: string; role: string }[]>(),
    supabase.from("coach_groups").select("user_id, group_id").returns<{ user_id: string; group_id: string }[]>(),
    supabase.from("board_permissions").select("user_id, permission").returns<{ user_id: string; permission: string }[]>(),
  ]);

  const accounts: Account[] = (people ?? []).map((p) => ({
    ...p,
    roles: (roles ?? []).filter((r) => r.user_id === p.user_id).map((r) => r.role),
    groupIds: (coachGroups ?? []).filter((c) => c.user_id === p.user_id).map((c) => c.group_id),
    perms: (perms ?? []).filter((x) => x.user_id === p.user_id).map((x) => x.permission),
  }));
  const team = accounts.filter((a) => a.roles.length);
  const others = accounts.filter((a) => !a.roles.length);
  const found = q ? others.filter((a) => plain(`${a.first_name} ${a.last_name} ${a.email ?? ""}`).includes(plain(q))) : others;

  return (
    <>
      <PageHeader
        title="Entrenadores y junta"
        subtitle="Quién lleva cada grupo y quién gestiona el club"
        action={
          <Link href="/junta" aria-label="Volver a Junta" className="flex size-11 flex-none items-center justify-center rounded-xl bg-navy/25 text-white">
            <ChevronLeft />
          </Link>
        }
      />
      <PageBody>
        {typeof sp.ok === "string" ? <Notice tone="ok">{sp.ok}</Notice> : null}
        {typeof sp.error === "string" ? <Notice tone="error">{sp.error}</Notice> : null}

        <section className="flex flex-col gap-2.5">
          <h2 className="section-title">Equipo actual</h2>
          <ul className="flex flex-col gap-2.5">
            {team.map((a) => <AccountCard key={a.user_id} a={a} groups={groups} />)}
          </ul>
        </section>

        <section className="flex flex-col gap-2.5">
          <h2 className="section-title">Nombrar a alguien</h2>
          <p className="text-sm text-muted">Aquí sale quien ya se ha creado la cuenta y ha rellenado sus datos. Toca su nombre para darle un papel.</p>
          {others.length > 8 || q ? (
            <form action="/junta/equipo" className="flex gap-2">
              <input className="input" type="search" name="q" defaultValue={q} placeholder="Nombre o email" aria-label="Buscar por nombre o email" />
              <button type="submit" className="btn btn-outline">Buscar</button>
            </form>
          ) : null}
          {found.length ? (
            <ul className="flex flex-col gap-2.5">
              {found.map((a) => <AccountCard key={a.user_id} a={a} groups={groups} />)}
            </ul>
          ) : (
            <p className="card px-4 py-5 text-center text-[15px] text-muted">
              {q ? "No hay nadie con ese nombre." : "Todavía no hay nadie más con cuenta en la app."}
            </p>
          )}
        </section>
      </PageBody>
    </>
  );
}

function AccountCard({ a, groups }: { a: Account; groups: Group[] }) {
  const president = a.roles.includes("presidente");
  const coach = a.roles.includes("entrenador");
  const board = a.roles.includes("junta");
  const age = ageOn(a.birth_date);
  const check = "flex min-h-11 items-center gap-3 text-[15px]";
  return (
    <li className="card overflow-hidden">
      <details>
        <summary className="flex min-h-14 cursor-pointer items-center justify-between gap-3 px-4 py-2.5">
          <span className="min-w-0">
            <span className="block text-[15px] font-bold">{a.first_name} {a.last_name}</span>
            <span className="block truncate text-[13px] text-muted">
              {a.email}
              {age !== null && age < 18 ? ` · ${age} años` : ""}
            </span>
          </span>
          <span className="flex flex-none flex-col items-end gap-1 text-xs font-bold">
            {president ? <span className="rounded-full bg-brand px-2.5 py-0.5 text-white">Presidencia</span> : null}
            {board ? <span className="rounded-full bg-blue-light px-2.5 py-0.5 text-blue-dark">Junta</span> : null}
            {coach ? <span className="rounded-full bg-teal-light px-2.5 py-0.5 text-teal-dark">Entrenador/a</span> : null}
            {!a.roles.length ? <span className="text-blue">Nombrar</span> : null}
          </span>
        </summary>
        <form action={saveRoles} className="flex flex-col gap-2 border-t border-line-soft px-4 py-3">
          <input type="hidden" name="user_id" value={a.user_id} />
          <div className="group/coach">
            <label className={`${check} font-bold`}>
              <input type="checkbox" name="coach" defaultChecked={coach} className="size-5 accent-blue" /> Entrenador/a
            </label>
            <fieldset className="hidden pl-8 group-has-[input[name=coach]:checked]/coach:block">
              <legend className="text-[13px] text-muted">Grupos que lleva. Podrá ver los datos de sus deportistas.</legend>
              {groups.map((g) => (
                <label key={g.id} className={check}>
                  <input type="checkbox" name="group" value={g.id} defaultChecked={a.groupIds.includes(g.id)} className="size-5 accent-blue" /> {g.name}
                </label>
              ))}
            </fieldset>
          </div>
          {president ? (
            <p className="text-[13px] text-muted">Presidencia ya tiene todos los permisos de la junta.</p>
          ) : (
            <div className="group/board">
              <label className={`${check} font-bold`}>
                <input type="checkbox" name="board" defaultChecked={board} className="size-5 accent-blue" /> Junta
              </label>
              <fieldset className="hidden pl-8 group-has-[input[name=board]:checked]/board:block">
                <legend className="text-[13px] text-muted">Podrá ver los datos de todo el club. Además, puede:</legend>
                {BOARD_PERMISSIONS.map((p) => (
                  <label key={p.id} className={check}>
                    <input type="checkbox" name="perm" value={p.id} defaultChecked={a.perms.includes(p.id)} className="size-5 accent-blue" /> {p.label}
                  </label>
                ))}
              </fieldset>
            </div>
          )}
          <SubmitButton className="btn btn-primary mt-1">Guardar</SubmitButton>
        </form>
      </details>
    </li>
  );
}
