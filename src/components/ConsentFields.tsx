// Casillas de autorización de imagen, separadas por canal
export const IMAGE_CHANNELS = [
  { kind: "imagen_redes", label: "Redes sociales del club" },
  { kind: "imagen_web", label: "Web del club" },
  { kind: "imagen_prensa", label: "Prensa, carteles y otras publicaciones" },
] as const;

export function ConsentFields({ defaults, prefix = "" }: { defaults?: Record<string, boolean>; prefix?: string }) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-1 text-sm font-semibold">Autorizo a publicar fotos y vídeos en:</legend>
      {IMAGE_CHANNELS.map((c) => (
        <label key={c.kind} className="flex min-h-11 items-center gap-3 rounded-xl border border-line px-3 text-[15px]">
          <input
            type="checkbox"
            name={prefix + c.kind}
            defaultChecked={defaults?.[c.kind] ?? false}
            className="size-5 accent-blue"
          />
          {c.label}
        </label>
      ))}
      <p className="text-[13px] text-muted">Puedes cambiarlo cuando quieras desde la app.</p>
    </fieldset>
  );
}
