import { Notice } from "@/components/Brand";
import { PageBody, PageHeader } from "@/components/Page";
import { getContext, personLabel } from "@/lib/club";
import { dayLong, dayNum, monthShort, timeOf, nowMs } from "@/lib/dates";
import { toggleRegistration } from "../actions";

export const metadata = { title: "Eventos" };

type EventRow = {
  id: string;
  kind: "evento" | "carrera" | "quedada";
  title: string;
  description: string | null;
  starts_at: string;
  place: string | null;
  level: string | null;
  registration_open: boolean;
  registration_closes_at: string | null;
};

const LEVEL: Record<string, { label: string; cls: string }> = {
  club: { label: "Organiza el club", cls: "bg-navy text-white" },
  navarra: { label: "Navarra", cls: "bg-blue-light text-blue-dark" },
  espana: { label: "España", cls: "bg-red-light text-red-dark" },
  escuela: { label: "Escuela", cls: "bg-orange-light text-orange-dark" },
};

export default async function EventosPage({ searchParams }: PageProps<"/eventos">) {
  const { supabase, family, userId } = await getContext();
  const sp = await searchParams;
  const tipo = typeof sp.tipo === "string" ? sp.tipo : "todos";

  let q = supabase
    .from("events")
    .select("id, kind, title, description, starts_at, place, level, registration_open, registration_closes_at")
    .gte("starts_at", new Date(nowMs() - 6 * 3600e3).toISOString())
    .order("starts_at")
    .limit(40);
  if (tipo !== "todos") q = q.eq("kind", tipo);
  const { data: events } = await q.returns<EventRow[]>();
  const eventIds = (events ?? []).map((e) => e.id);
  const { data: regs } = eventIds.length
    ? await supabase.from("registrations").select("event_id, person_id").in("event_id", eventIds)
    : { data: [] };

  const famIds = new Set(family.map((f) => f.id));
  const now = nowMs();
  const tabs = [
    { id: "todos", label: "Todo" },
    { id: "carrera", label: "Carreras" },
    { id: "evento", label: "Club" },
    { id: "quedada", label: "Quedadas" },
  ];

  return (
    <>
      <PageHeader title="Eventos" subtitle="Carreras, eventos del club y quedadas">
        <div role="group" aria-label="Filtrar" className="mt-4 flex flex-wrap gap-2">
          {tabs.map((t) => (
            <a
              key={t.id}
              href={t.id === "todos" ? "/eventos" : `/eventos?tipo=${t.id}`}
              aria-current={tipo === t.id ? "true" : undefined}
              className={`flex min-h-11 items-center rounded-full px-4 text-[15px] font-bold ${tipo === t.id ? "bg-white text-navy" : "bg-white/12 text-white"}`}
            >
              {t.label}
            </a>
          ))}
        </div>
      </PageHeader>
      <PageBody>
        {typeof sp.error === "string" ? <Notice tone="error">{sp.error}</Notice> : null}
        {!events?.length ? (
          <p className="card px-4 py-5 text-center text-[15px] text-muted">No hay eventos próximos.</p>
        ) : (
          events.map((e) => {
            const all = (regs ?? []).filter((r) => r.event_id === e.id);
            const mine = new Set(all.filter((r) => famIds.has(r.person_id)).map((r) => r.person_id));
            const open =
              e.kind !== "evento" ||
              (e.registration_open && (!e.registration_closes_at || new Date(e.registration_closes_at).getTime() > now));
            const lv = e.level ? LEVEL[e.level] : null;
            const candidates = e.kind === "evento" || e.kind === "carrera" ? family.filter((p) => p.is_athlete) : family;
            return (
              <article key={e.id} className="card flex flex-col gap-3 p-3.5">
                <div className="flex items-start gap-3">
                  <div className={`flex h-14 w-[52px] flex-none flex-col items-center justify-center rounded-[10px] ${e.level === "club" ? "bg-navy text-white" : "bg-blue-light text-navy"}`}>
                    <span className={`text-[11px] font-bold tracking-wider ${e.level === "club" ? "text-sky" : "text-blue-dark"}`}>{monthShort(e.starts_at)}</span>
                    <span className="font-display text-2xl font-bold leading-none">{dayNum(e.starts_at)}</span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <h2 className="text-base font-bold leading-tight">{e.title}</h2>
                    <p className="text-[13px] text-muted">
                      {dayLong(e.starts_at)} · {timeOf(e.starts_at)}
                      {e.place ? ` · ${e.place}` : ""}
                    </p>
                    <p className="mt-1 flex flex-wrap items-center gap-1.5 text-xs font-bold">
                      {lv ? <span className={`rounded-full px-2 py-0.5 ${lv.cls}`}>{lv.label}</span> : null}
                      {e.kind !== "evento" ? <span className="text-[#3B4560]">{all.length} del club van</span> : null}
                      {e.kind === "evento" && !open ? <span className="text-red">Inscripción cerrada</span> : null}
                    </p>
                  </div>
                </div>
                {e.description ? <p className="whitespace-pre-line text-sm text-[#3B4560]">{e.description}</p> : null}
                {open && candidates.length ? (
                  <div className="flex flex-wrap gap-2">
                    {candidates.map((p) => {
                      const on = mine.has(p.id);
                      return (
                        <form key={p.id} action={toggleRegistration}>
                          <input type="hidden" name="event_id" value={e.id} />
                          <input type="hidden" name="person_id" value={p.id} />
                          <input type="hidden" name="on" value={on ? "0" : "1"} />
                          <button
                            type="submit"
                            aria-pressed={on}
                            className={`btn min-h-11 px-3.5 text-[15px] ${on ? "btn-primary" : "btn-outline"}`}
                          >
                            {on ? "✓ " : ""}
                            {personLabel(p, userId)}
                            {e.kind === "evento" ? (on ? " inscrito" : "") : on ? " va" : ""}
                          </button>
                        </form>
                      );
                    })}
                  </div>
                ) : null}
              </article>
            );
          })
        )}
      </PageBody>
    </>
  );
}
