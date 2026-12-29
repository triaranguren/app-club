// Pantalla provisional que se ve al instante mientras llegan los datos
export function PageSkeleton({ title, cards = 3 }: { title: string; cards?: number }) {
  return (
    <>
      <header className="border-b-4 border-accent bg-brand px-5 pb-5 pt-[max(1.4rem,env(safe-area-inset-top))] text-white">
        <div className="mx-auto max-w-md">
          <h1 className="font-display text-[34px] font-bold leading-none">{title}</h1>
          <div className="skeleton-dark mt-2.5 h-4 w-44 rounded-md" />
        </div>
      </header>
      <main className="mx-auto flex max-w-md flex-col gap-3 px-4 pb-28 pt-5" aria-busy="true" aria-label="Cargando">
        <div className="skeleton h-5 w-28 rounded-md" />
        {Array.from({ length: cards }).map((_, i) => (
          <div key={i} className="card flex items-center gap-3 p-3">
            <div className="skeleton size-14 flex-none rounded-[10px]" />
            <div className="flex flex-1 flex-col gap-2">
              <div className="skeleton h-4 w-3/4 rounded-md" />
              <div className="skeleton h-3.5 w-1/2 rounded-md" />
            </div>
          </div>
        ))}
      </main>
    </>
  );
}
