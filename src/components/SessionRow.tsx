import { timeOf } from "@/lib/dates";

export type SessionView = {
  id: string;
  starts_at: string;
  ends_at: string;
  discipline: string;
  place: string;
  status: "programado" | "cancelado" | "cambiado";
  note: string | null;
  groupName: string;
  who: { label: string; bg: string; fg: string }[];
};

export function SessionRow({ s }: { s: SessionView }) {
  const cancelled = s.status === "cancelado";
  return (
    <li className="flex items-center gap-3 border-b border-line-soft px-3.5 py-3 last:border-b-0">
      <div className={`w-[52px] flex-none font-display text-xl font-bold ${cancelled ? "text-faint line-through" : ""}`}>
        {timeOf(s.starts_at)}
      </div>
      <div className="min-w-0 flex-1">
        <p className={`text-[15px] font-semibold ${cancelled ? "text-[#6B7488] line-through" : ""}`}>
          {s.discipline} · {s.groupName}
        </p>
        {cancelled ? (
          <p className="text-[13px] font-bold text-red">Cancelado{s.note ? ` · ${s.note}` : ""}</p>
        ) : s.status === "cambiado" ? (
          <p className="text-[13px] font-bold text-orange-dark">Cambiado{s.note ? ` · ${s.note}` : ""}</p>
        ) : (
          <p className="text-[13px] text-muted">
            {s.place} · hasta {timeOf(s.ends_at)}
          </p>
        )}
      </div>
      <div className="flex flex-col items-end gap-1">
        {s.who.map((w) => (
          <span key={w.label} className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${w.bg} ${w.fg}`}>{w.label}</span>
        ))}
      </div>
    </li>
  );
}
