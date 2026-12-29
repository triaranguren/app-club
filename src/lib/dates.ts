// Fechas siempre en hora de Madrid, se abra la app donde se abra.
export const TZ = "Europe/Madrid";

const fmt = (opts: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("es-ES", { timeZone: TZ, ...opts });

export const timeOf = (d: string | Date) => fmt({ hour: "2-digit", minute: "2-digit" }).format(new Date(d));
export const dayLong = (d: string | Date) =>
  capitalize(fmt({ weekday: "long", day: "numeric", month: "long" }).format(new Date(d)).replace(",", ""));
export const dayShort = (d: string | Date) => fmt({ weekday: "short", day: "numeric" }).format(new Date(d));
export const monthShort = (d: string | Date) =>
  fmt({ month: "short" }).format(new Date(d)).replace(".", "").toUpperCase();
export const dayNum = (d: string | Date) => fmt({ day: "numeric" }).format(new Date(d));

export function capitalize(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

// Fecha (AAAA-MM-DD) de "hoy" en Madrid
export function todayISO(now = new Date()) {
  return fmt({ year: "numeric", month: "2-digit", day: "2-digit" }).format(now).split("/").reverse().join("-");
}

export function addDays(iso: string, n: number) {
  const d = new Date(iso + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

// Lunes de la semana de una fecha AAAA-MM-DD
export function mondayOf(iso: string) {
  const d = new Date(iso + "T12:00:00Z");
  const dow = (d.getUTCDay() + 6) % 7; // 0 = lunes
  return addDays(iso, -dow);
}

// Diferencia de Madrid con UTC (en minutos) en un instante dado: +60 en invierno, +120 en verano
function madridOffsetMinutes(at: Date) {
  const part = new Intl.DateTimeFormat("en-US", { timeZone: TZ, timeZoneName: "shortOffset" })
    .formatToParts(at)
    .find((p) => p.type === "timeZoneName")?.value ?? "GMT+1";
  const m = part.match(/GMT([+-])(\d{1,2})(?::(\d{2}))?/);
  if (!m) return 60;
  return (m[1] === "-" ? -1 : 1) * (Number(m[2]) * 60 + Number(m[3] ?? 0));
}

// Inicio y fin (en UTC) de un día de Madrid, para consultas a la base de datos
export function madridDayRange(iso: string, days = 1) {
  const midday = new Date(iso + "T12:00:00Z");
  const start = new Date(new Date(iso + "T00:00:00Z").getTime() - madridOffsetMinutes(midday) * 60000);
  const endIso = addDays(iso, days);
  const endMid = new Date(endIso + "T12:00:00Z");
  const end = new Date(new Date(endIso + "T00:00:00Z").getTime() - madridOffsetMinutes(endMid) * 60000);
  return { start: start.toISOString(), end: end.toISOString() };
}

// Fecha AAAA-MM-DD (de Madrid) de un instante
export function madridISO(d: string | Date) {
  return todayISO(new Date(d));
}

export function ageOn(birth: string | null, iso = todayISO()) {
  if (!birth) return null;
  const [y, m, d] = birth.split("-").map(Number);
  const [ty, tm, td] = iso.split("-").map(Number);
  return ty - y - (tm < m || (tm === m && td < d) ? 1 : 0);
}

// Momento actual (en el servidor cada petición es nueva, así que no hay problema de pureza)
export function nowMs() {
  return Date.now();
}
