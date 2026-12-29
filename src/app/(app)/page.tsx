import Link from "next/link";
import { PageBody, PageHeader } from "@/components/Page";
import { AlertIcon } from "@/components/Icons";
import { SessionRow } from "@/components/SessionRow";
import { getContext } from "@/lib/club";
import { dayLong, dayNum, madridDayRange, madridISO, monthShort, todayISO, nowMs } from "@/lib/dates";
import { familySessions } from "@/lib/sessions";

export const metadata = { title: "Hoy" };

type EventRow = { id: string; kind: string; title: string; starts_at: string; place: string | null; registration_open: boolean };
type NoticeRow = { id: string; title: string; body: string; send_at: string };

export default async function HoyPage() {
  const { supabase, me, family, groups, userId } = await getContext();
  const today = todayISO();
  const range = madridDayRange(today);
  const soon = madridDayRange(today, 3);

  const [sessions, upcoming, { data: events }, { data: notices }] = await Promise.all([
    familySessions(supabase, family, groups, userId, range.start, range.end),
    familySessions(supabase, family, groups, userId, range.end, soon.end),
    supabase
      .from("events")
      .select("id, kind, title, starts_at, place, registration_open")
      .gte("starts_at", new Date().toISOString())
      .order("starts_at")
      .limit(3)
      .returns<EventRow[]>(),
    supabase
      .from("notices")
      .select("id, title, body, send_at")
      .lte("send_at", new Date().toISOString())
      .gte("send_at", new Date(nowMs() - 7 * 864e5).toISOString())
      .order("send_at", { ascending: false })
      .limit(3)
      .returns<NoticeRow[]>(),
  ]);

  const changes = [...sessions, ...upcoming].filter((s) => s.status !== "programado");
  const active = sessions.filter((s) => s.status !== "cancelado").length;

  return (
    <>
      <PageHeader
        kicker
        title={`Hola, ${me!.first_name}`}
        subtitle={`${dayLong(today + "T12:00:00Z")} · ${active === 0 ? "sin entrenos hoy" : active === 1 ? "1 entreno en tu familia" : `${active} entrenos en tu familia`}`}
      />
      <PageBody>
        {changes.map((s) => (
          <div key={s.id} role="alert" className="flex gap-3 rounded-[14px] border border-[#F5C2C4] bg-red-light px-3.5 py-3">
            <AlertIcon className="mt-0.5 flex-none text-red" />
            <div>
              <p className="text-[15px] font-bold text-red-dark">
                {s.discipline} · {s.groupName} {s.status === "cancelado" ? "cancelado" : "cambiado"}
                {madridISO(s.starts_at) === today ? " hoy" : ` (${dayLong(s.starts_at).toLowerCase()})`}
              </p>
              {s.note ? <p className="text-sm text-[#5B2A2D]">{s.note}</p> : null}
              <p className="text-sm text-[#5B2A2D]">Afecta a {s.who.map((w) => w.label).join(" y ")}.</p>
            </div>
          </div>
        ))}

        {notices?.length ? (
          <section className="flex flex-col gap-2.5">
            <h2 className="section-title">Avisos</h2>
            {notices.map((n) => (
              <article key={n.id} className="card px-4 py-3">
                <p className="text-[15px] font-bold">{n.title}</p>
                <p className="whitespace-pre-line text-sm text-[#3A4A61]">{n.body}</p>
              </article>
            ))}
          </section>
        ) : null}

        <section className="flex flex-col gap-2.5">
          <div className="flex items-baseline justify-between">
            <h2 className="section-title">Hoy</h2>
            <Link href="/calendario" className="text-sm font-semibold text-blue">Ver semana</Link>
          </div>
          {sessions.length ? (
            <ul className="card overflow-hidden">
              {sessions.map((s) => <SessionRow key={s.id} s={s} />)}
            </ul>
          ) : (
            <p className="card px-4 py-5 text-center text-[15px] text-muted">Hoy no hay entrenos en tu familia.</p>
          )}
        </section>

        <section className="flex flex-col gap-2.5">
          <div className="flex items-baseline justify-between">
            <h2 className="section-title">Próximamente</h2>
            <Link href="/eventos" className="text-sm font-semibold text-blue">Ver eventos</Link>
          </div>
          {events?.length ? (
            events.map((e) => (
              <Link key={e.id} href="/eventos" className="card flex items-center gap-3 p-3">
                <div className="flex h-14 w-[52px] flex-none flex-col items-center justify-center rounded-[10px] border-b-4 border-accent bg-brand text-white">
                  <span className="text-[11px] font-bold tracking-wider text-sky">{monthShort(e.starts_at)}</span>
                  <span className="font-display text-2xl font-bold leading-none">{dayNum(e.starts_at)}</span>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[15px] font-bold leading-tight">{e.title}</p>
                  <p className="text-[13px] text-muted">{e.place ?? ""}</p>
                </div>
              </Link>
            ))
          ) : (
            <p className="card px-4 py-5 text-center text-[15px] text-muted">Todavía no hay eventos publicados.</p>
          )}
        </section>
      </PageBody>
    </>
  );
}
