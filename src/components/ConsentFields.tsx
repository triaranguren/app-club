// Autorización de imagen en una sola casilla.
// En la base de datos se siguen guardando los tres canales (redes, web, prensa)
// con el mismo valor, por si más adelante se quiere volver a separar.
export const IMAGE_CHANNELS = [
  { kind: "imagen_redes", label: "Redes sociales del club" },
  { kind: "imagen_web", label: "Web del club" },
  { kind: "imagen_prensa", label: "Prensa, carteles y otras publicaciones" },
] as const;

export const IMAGE_FIELD = "imagen";

/** true si la persona tiene autorizados todos los canales */
export function imageGranted(consents?: Record<string, boolean>) {
  return IMAGE_CHANNELS.every((c) => consents?.[c.kind]);
}

export function ConsentFields({ defaults }: { defaults?: Record<string, boolean> }) {
  return (
    <div className="flex flex-col gap-2">
      <label className="flex min-h-11 items-start gap-3 rounded-xl border border-line px-3 py-2.5 text-[15px]">
        <input
          type="checkbox"
          name={IMAGE_FIELD}
          defaultChecked={imageGranted(defaults)}
          className="mt-0.5 size-5 shrink-0 accent-blue"
        />
        <span>Autorizo al club a publicar fotos y vídeos en sus redes sociales, su web, la prensa y carteles.</span>
      </label>
      <p className="text-[13px] text-muted">Puedes cambiarlo cuando quieras desde la app.</p>
    </div>
  );
}
