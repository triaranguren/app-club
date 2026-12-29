import Link from "next/link";
import { PageBody, PageHeader } from "@/components/Page";
import { ChevronLeft, ChevronRight } from "@/components/Icons";
import { SessionRow } from "@/components/SessionRow";
import { getContext, personLabel } from "@/lib/club";
import { addDays, dayLong, madridDayRange, madridISO, mondayOf, todayISO } from "@/lib/dates";
import { familySessions } from "@/lib/sessions";

export const metadata = { title: "Calendario" };

const DOW = ["L", "M", "X", "J", "V", "S", "D"];

export default async function CalendarioPage({ searchParams }: PageProps<"/calendario">) {
  const { supabase, family, groups, userId } = await getContext();
  const sp = await searchParams;
  const today = todayISO();
  const semana = typeof sp.semana === "string" && /^\d{4}-\d{2}-\d{2}$/.test(sp.semana) ? mondayOf(sp.semana) : mondayOf(today);
  const quien = typeof sp.p === "string" ? sp.p : "todos";
  const dia = typeof sp.dia === "string" && /^\d{4}-\d{2}-\d{2}$/.test(sp.dia) ? sp.dia : null;

  const range = madridDayRange(semana, 7);
  const athletes = family.filter((p) => p.is_athlete && p.group_id);
  const sessions = await familySessions(
    supabase, family, groups, userId, range.start, range.end,
    quien === "todos" ? undefined : quien,
  );
  const { data: events } = await supabase
    .from("events")
    .select("id, kind, title, starts_at, place")
    .gte("starts_at", range.start)
    .lt("starts_at", range.end)
    .order("starts_at");

  const days = Array.from({ length: 7 }, (_, i) => addDays(semana, i));
  const byDay = (d: string) => sessions.filter((s) => madridISO(s.starts_at) === d);
  const eventsByDay = (d: string) => (events ?? []).filter((e) => madridISO(e.starts_at) === d);
  const shown = dia ? [dia] : days.filter((d) => byDay(d).length || eventsByDay(d).length);

  const link = (over: Record<string, string | null>) => {
    const q = new URLSearchParams();
    const merged = { semana, p: quien, dia, ...over };
    Object.entries(merged).forEach(([k, v]) => {
      if (v && !(k === "p" && v === "todos")) q.set(k, v);
    });
    return `/calendario?${q.toString()}`;
  };

  const last = addDays(semana, 6);
  const label = `Semana del ${Number(semana.slice(8))} al ${dayLong(last + "T12:00:00Z").split(" ").slice(1).join(" ")}`;

  return (
    <>
      <PageHeader title="Calendario" subtitle={label}>
        {athletes.length > 1 ? (
          <div role="group" aria-label="Ver calendario de" className="mt-4 flex flex-wrap gap-2">
            {[{ id: "todos", label: "Todos" }, ...athletes.map((p) => ({ id: p.id, label: personLabel(p, userId) }))].map((o) => (
              <Link
                key={o.id}
                href={link({ p: o.id })}
                aria-current={quien === o.id ? "true" : undefined}
                className={`flex min-h-11 items-center rounded-full px-4 text-[15px] font-bold ${quien === o.id ? "bg-white text-navy" : "bg-navy/25 text-white"}`}
              >
                {o.label}
              </Link>
            ))}
          </div>
        ) : null}
        <div className="mt-4 flex items-center gap-1.5">
          <Link href={link({ semana: addDays(semana, -7), dia: null })} aria-label="Semana anterior" className="flex size-11 flex-none items-center justify-center rounded-xl bg-navy/25 text-white">
            <ChevronLeft />
          </Link>
          <div className="grid flex-1 grid-cols-7 gap-1">
            {days.map((d, i) => {
              const has = byDay(d);
              const cancel = has.some((s) => s.status === "cancelado");
              const sel = dia === d;
              const isToday = d === today;
              return (
                <Link
                  key={d}
                  href={link({ dia: sel ? null : d })}
                  aria-label={`${dayLong(d + "T12:00:00Z")}: ${has.length} entrenos`}
                  aria-current={sel ? "date" : undefined}
                  className={`flex h-16 flex-col items-center justify-center gap-0.5 rounded-xl ${sel ? "bg-white text-navy" : isToday ? "bg-navy/60 text-white" : "bg-navy/25 text-white"}`}
                >
                  <span className={`text-xs font-bold ${sel ? "text-muted" : "text-sky"}`}>{DOW[i]}</span>
                  <span className="font-display text-[22px] font-bold leading-none">{Number(d.slice(8))}</span>
                  <span className={`size-1.5 rounded-full ${has.length ? (cancel ? "bg-accent ring-2 ring-white" : sel ? "bg-blue" : "bg-sky") : "bg-transparent"}`} />
                </Link>
              );
            })}
          </div>
          <Link href={link({ semana: addDays(semana, 7), dia: null })} aria-label="Semana siguiente" className="flex size-11 flex-none items-center justify-center rounded-xl bg-navy/25 text-white">
            <ChevronRight />
          </Link>
        </div>
      </PageHeader>
      <PageBody>
        {athletes.length === 0 ? (
          <p className="card px-4 py-5 text-[15px] text-muted">
            Aún no hay ningún deportista con grupo en tu familia. Añádelo desde{" "}
            <Link href="/familia" className="font-semibold text-blue">Familia</Link>.
          </p>
        ) : shown.length === 0 ? (
          <p className="card px-4 py-5 text-center text-[15px] text-muted">Semana libre. ¡A descansar!</p>
        ) : (
          shown.map((d) => (
            <section key={d} className="flex flex-col gap-2.5">
              <h2 className="section-title">{dayLong(d + "T12:00:00Z")}</h2>
              {eventsByDay(d).map((e) => (
                <Link key={e.id} href="/eventos" className="card flex items-center justify-between gap-3 border-l-0 px-4 py-3">
                  <span className="text-[15px] font-bold">{e.title}</span>
                  <span className="rounded-full bg-brand px-2.5 py-0.5 text-xs font-bold text-white">
                    {e.kind === "carrera" ? "Carrera" : e.kind === "quedada" ? "Quedada" : "Club"}
                  </span>
                </Link>
              ))}
              {byDay(d).length ? (
                <ul className="card overflow-hidden">{byDay(d).map((s) => <SessionRow key={s.id} s={s} />)}</ul>
              ) : dia ? (
                <p className="card px-4 py-5 text-center text-[15px] text-muted">Día libre. ¡A descansar!</p>
              ) : null}
            </section>
          ))
        )}
      </PageBody>
    </>
  );
}
