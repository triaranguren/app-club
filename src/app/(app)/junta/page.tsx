import Link from "next/link";
import { redirect } from "next/navigation";
import { Notice } from "@/components/Brand";
import { ChevronRight } from "@/components/Icons";
import { PageBody, PageHeader } from "@/components/Page";
import { getContext } from "@/lib/club";
import { addDays, mondayOf, todayISO } from "@/lib/dates";
import { createEvent, generateSessions, sendNotice } from "../actions";
import { SubmitButton } from "@/components/SubmitButton";

export const metadata = { title: "Junta" };

export default async function JuntaPage({ searchParams }: PageProps<"/junta">) {
  const { supabase, isBoard, isPresident, groups, userId } = await getContext();
  if (!isBoard) redirect("/");
  const sp = await searchParams;

  const [{ count: athletes }, { count: families }, { data: people }, { data: consents }, { data: perms }] = await Promise.all([
    supabase.from("people").select("id", { count: "exact", head: true }).eq("is_athlete", true),
    supabase.from("families").select("id", { count: "exact", head: true }),
    supabase.from("people").select("id, group_id").eq("is_athlete", true),
    supabase.from("current_consents").select("person_id, kind, granted").eq("kind", "imagen_redes"),
    supabase.from("board_permissions").select("permission").eq("user_id", userId),
  ]);
  const withRedes = new Set((consents ?? []).filter((c) => c.granted).map((c) => c.person_id));
  const sinRedes = (people ?? []).filter((p) => !withRedes.has(p.id)).length;
  const escuela = (people ?? []).filter((p) => groups.find((g) => g.id === p.group_id)?.section === "escuela").length;

  // Cada miembro de la junta ve solo lo que presidencia le ha permitido hacer
  const can = (p: string) => isPresident || (perms ?? []).some((x) => x.permission === p);

  const nextMonday = addDays(mondayOf(todayISO()), 7);

  return (
    <>
      <PageHeader title="Gestión del club" subtitle={isPresident ? "Presidencia · todos los permisos" : "Junta"} />
      <PageBody>
        {typeof sp.ok === "string" ? <Notice tone="ok">{sp.ok}</Notice> : null}
        {typeof sp.error === "string" ? <Notice tone="error">{sp.error}</Notice> : null}

        <div className="grid grid-cols-3 gap-2">
          {[
            { n: escuela, l: "en la escuela" },
            { n: (athletes ?? 0) - escuela, l: "adultos" },
            { n: families ?? 0, l: "familias" },
          ].map((s) => (
            <div key={s.l} className="card px-3 py-2">
              <p className="font-display text-3xl font-bold leading-tight">{s.n}</p>
              <p className="text-[13px] text-muted">{s.l}</p>
            </div>
          ))}
        </div>
        {sinRedes > 0 ? (
          <p className="rounded-xl bg-red-light px-4 py-3 text-sm font-bold text-red-dark">
            {sinRedes} {sinRedes === 1 ? "deportista no tiene" : "deportistas no tienen"} autorización para redes sociales.
          </p>
        ) : null}

        {isPresident ? (
          <Link href="/junta/equipo" className="card flex min-h-14 items-center justify-between gap-3 px-4 py-3">
            <span>
              <span className="block text-[15px] font-bold">Entrenadores y junta</span>
              <span className="block text-[13px] text-muted">Nombrar a gente y elegir qué puede hacer</span>
            </span>
            <span className="flex-none text-blue"><ChevronRight /></span>
          </Link>
        ) : !perms?.length ? (
          <Notice tone="info">Puedes ver los datos del club. Para enviar avisos o crear eventos, pide permiso a presidencia.</Notice>
        ) : null}

        {can("avisos") ? <section className="flex flex-col gap-2.5">
          <h2 className="section-title">Enviar aviso</h2>
          <form action={sendNotice} className="card flex flex-col gap-3 p-4">
            <label className="label">
              Para
              <select name="target" className="input" defaultValue="todos">
                <option value="todos">Todo el club</option>
                <option value={groups.filter((g) => g.section === "escuela").map((g) => g.id).join(",")}>Toda la escuela</option>
                {groups.map((g) => (
                  <option key={g.id} value={g.id}>{g.name}</option>
                ))}
              </select>
            </label>
            <label className="label">Título<input className="input" name="title" required maxLength={80} /></label>
            <label className="label">Mensaje<textarea className="input min-h-24" name="body" required rows={3} /></label>
            <SubmitButton className="btn btn-primary">Enviar aviso</SubmitButton>
          </form>
        </section> : null}

        {can("eventos") ? <section className="flex flex-col gap-2.5">
          <h2 className="section-title">Crear evento o carrera</h2>
          <form action={createEvent} className="card flex flex-col gap-3 p-4">
            <label className="label">
              Tipo
              <select name="kind" className="input" defaultValue="evento">
                <option value="evento">Evento del club (con inscripción)</option>
                <option value="carrera">Carrera del calendario</option>
                <option value="quedada">Quedada</option>
              </select>
            </label>
            <label className="label">Título<input className="input" name="title" required /></label>
            <div className="grid grid-cols-2 gap-3">
              <label className="label">Fecha<input className="input" name="date" type="date" required /></label>
              <label className="label">Hora<input className="input" name="time" type="time" defaultValue="09:00" /></label>
            </div>
            <label className="label">Lugar<input className="input" name="place" /></label>
            <label className="label">
              Ámbito
              <select name="level" className="input" defaultValue="">
                <option value="">—</option>
                <option value="club">Organiza el club</option>
                <option value="navarra">Navarra</option>
                <option value="espana">España</option>
                <option value="escuela">Escuela (Juegos Deportivos)</option>
              </select>
            </label>
            <label className="label">Descripción<textarea className="input min-h-20" name="description" rows={3} /></label>
            <label className="flex min-h-11 items-center gap-3 text-[15px]">
              <input type="checkbox" name="registration_open" className="size-5 accent-blue" defaultChecked /> Abrir inscripción (eventos del club)
            </label>
            <label className="label">Cierre de inscripción<input className="input" name="closes" type="date" /></label>
            <SubmitButton className="btn btn-primary">Crear</SubmitButton>
          </form>
        </section> : null}

        {can("entrenos") ? <section className="flex flex-col gap-2.5">
          <h2 className="section-title">Entrenos</h2>
          <form action={generateSessions} className="card flex flex-col gap-3 p-4">
            <p className="text-sm text-muted">
              Crea los entrenos de un periodo a partir de los horarios fijos de cada grupo. Los que ya existen no se duplican.
            </p>
            <div className="grid grid-cols-2 gap-3">
              <label className="label">Desde<input className="input" name="from" type="date" defaultValue={nextMonday} required /></label>
              <label className="label">Hasta<input className="input" name="to" type="date" defaultValue={addDays(nextMonday, 27)} required /></label>
            </div>
            <SubmitButton className="btn btn-outline">Generar entrenos</SubmitButton>
          </form>
        </section> : null}
      </PageBody>
    </>
  );
}
