import { ClubBadge } from "./Brand";

export function PageHeader({
  title, subtitle, kicker, action, children,
}: { title: string; subtitle?: string; kicker?: boolean; action?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <header className="border-b-4 border-accent bg-brand px-5 pb-5 pt-[max(1.4rem,env(safe-area-inset-top))] text-white">
      <div className="mx-auto max-w-md">
        {kicker ? (
          <div className="mb-3 flex items-center gap-2.5">
            <ClubBadge />
            <span className="text-xs font-semibold uppercase tracking-[1.5px] text-sky">Triatlón Valle de Aranguren</span>
          </div>
        ) : null}
        <div className="flex items-end justify-between gap-3">
          <div>
            <h1 className="font-display text-[34px] font-bold leading-none">{title}</h1>
            {subtitle ? <p className="mt-1.5 text-[15px] text-mist">{subtitle}</p> : null}
          </div>
          {action}
        </div>
        {children}
      </div>
    </header>
  );
}

export function PageBody({ children }: { children: React.ReactNode }) {
  return <main className="mx-auto flex max-w-md flex-col gap-5 px-4 pb-28 pt-4">{children}</main>;
}

export function Chip({ label, className = "" }: { label: string; className?: string }) {
  return <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${className}`}>{label}</span>;
}
