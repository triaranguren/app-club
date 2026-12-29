export function ClubBadge({ size = 40 }: { size?: number }) {
  return (
    <div
      aria-hidden="true"
      className="flex flex-none items-center justify-center rounded-full bg-white font-display font-bold text-brand"
      style={{ width: size, height: size, fontSize: size * 0.38 }}
    >
      TRI
    </div>
  );
}

export function AuthShell({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <div className="min-h-dvh bg-bg">
      <header className="bg-brand px-6 pb-10 pt-[max(2.5rem,env(safe-area-inset-top))] text-white">
        <div className="mx-auto flex max-w-md items-center gap-3">
          <ClubBadge />
          <span className="text-xs font-semibold uppercase tracking-[1.5px] text-sky">Triatlón Valle de Aranguren</span>
        </div>
        <div className="mx-auto mt-6 max-w-md">
          <h1 className="font-display text-4xl font-bold leading-none">{title}</h1>
          {subtitle ? <p className="mt-2 text-[15px] text-mist">{subtitle}</p> : null}
        </div>
      </header>
      <main className="mx-auto -mt-5 max-w-md px-4 pb-12">
        <div className="card p-5">{children}</div>
      </main>
    </div>
  );
}

export function Notice({ tone, children }: { tone: "error" | "ok" | "info"; children: React.ReactNode }) {
  const cls =
    tone === "error"
      ? "bg-red-light border-[#F5C2C4] text-red-dark"
      : tone === "ok"
        ? "bg-green-light border-[#A8DDBE] text-green-dark"
        : "bg-blue-light border-[#B9D3EE] text-navy-soft";
  return (
    <div role={tone === "error" ? "alert" : "status"} className={`rounded-xl border px-4 py-3 text-[15px] font-medium ${cls}`}>
      {children}
    </div>
  );
}
