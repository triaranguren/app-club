import { Notice } from "@/components/Brand";
import { ConsentFields, IMAGE_CHANNELS } from "@/components/ConsentFields";
import { PageBody, PageHeader } from "@/components/Page";
import { colorFor, getContext } from "@/lib/club";
import { ageOn } from "@/lib/dates";
import { signOut } from "../../(auth)/actions";
import { addMember, createInvite, saveConsents } from "../actions";

export const metadata = { title: "Mi familia" };

export default async function FamiliaPage({ searchParams }: PageProps<"/familia">) {
  const { supabase, family, groups, userId, familyIds } = await getContext();
  const sp = await searchParams;
  const ids = family.map((p) => p.id);
  const { data: consents } = ids.length
    ? await supabase.from("current_consents").select("person_id, kind, granted, created_at").in("person_id", ids)
    : { data: [] };
  const { data: tutors } = familyIds.length
    ? await supabase.from("family_members").select("user_id").in("family_id", familyIds)
    : { data: [] };

  const consentOf = (pid: string) =>
    Object.fromEntries((consents ?? []).filter((c) => c.person_id === pid).map((c) => [c.kind, c.granted as boolean]));
  const lastChange = (pid: string) =>
    (consents ?? [])
      .filter((c) => c.person_id === pid)
      .map((c) => c.created_at as string)
      .sort()
      .at(-1);
  const athletes = family.filter((p) => p.is_athlete).length;
  const groupName = (id: string | null) => groups.find((g) => g.id === id)?.name;
  const isTutor = familyIds.length > 0;

  return (
    <>
      <PageHeader
        title="Mi familia"
        subtitle={`${athletes} ${athletes === 1 ? "deportista" : "deportistas"} · ${tutors?.length ?? 1} ${tutors?.length === 1 ? "tutor" : "tutores"}`}
      />
      <PageBody>
        {sp.nuevo ? <Notice tone="info">¡Perfil creado! Ahora añade a tus hijos si entrenan en el club.</Notice> : null}
        {typeof sp.ok === "string" ? <Notice tone="ok">{sp.ok}</Notice> : null}
        {typeof sp.error === "string" ? <Notice tone="error">{sp.error}</Notice> : null}

        <ul className="flex flex-col gap-3">
          {family.map((p, i) => {
            const age = ageOn(p.birth_date);
            const c = colorFor(i);
            const minorOwnAccount = p.user_id === userId && age !== null && age < 14;
            return (
              <li key={p.id} className="card overflow-hidden">
                <div className="flex items-center gap-3 px-4 py-3">
                  <div className={`flex size-11 flex-none items-center justify-center rounded-full text-base font-bold ${c.bg} ${c.fg}`}>
                    {p.first_name.charAt(0)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-base font-bold">
                      {p.first_name} {p.last_name}
                      {p.user_id === userId ? <span className="font-medium text-muted"> (tú)</span> : null}
                    </p>
                    <p className="text-[13px] text-muted">
                      {p.is_athlete ? (groupName(p.group_id) ?? "Sin grupo") : "No entrena"}
                      {age !== null ? ` · ${age} años` : ""}
                    </p>
                  </div>
                  {age !== null && age >= 13 && age < 14 ? (
                    <span className="rounded-full bg-blue-light px-2.5 py-1 text-xs font-bold text-blue-dark">Cumple 14</span>
                  ) : null}
                </div>
                <details className="border-t border-line-soft">
                  <summary className="flex min-h-11 cursor-pointer items-center justify-between px-4 text-sm font-semibold text-blue">
                    Uso de imagen
                    <span className="flex gap-1.5">
                      {IMAGE_CHANNELS.map((ch) => (
                        <span
                          key={ch.kind}
                          title={ch.label}
                          className={`size-2.5 rounded-full ${consentOf(p.id)[ch.kind] ? "bg-green" : "border-2 border-red bg-white"}`}
                        />
                      ))}
                    </span>
                  </summary>
                  {minorOwnAccount ? (
                    <p className="px-4 pb-4 text-sm text-muted">Las autorizaciones de menores de 14 años las gestionan sus tutores.</p>
                  ) : (
                    <form action={saveConsents} className="flex flex-col gap-3 px-4 pb-4">
                      <input type="hidden" name="person_id" value={p.id} />
                      <ConsentFields defaults={consentOf(p.id)} />
                      {lastChange(p.id) ? (
                        <p className="text-xs text-muted">
                          Último cambio: {new Date(lastChange(p.id)!).toLocaleDateString("es-ES", { timeZone: "Europe/Madrid" })}
                        </p>
                      ) : null}
                      <button className="btn btn-outline" type="submit">Guardar autorizaciones</button>
                    </form>
                  )}
                </details>
              </li>
            );
          })}
        </ul>

        {isTutor ? (
          <>
            <details className="card" open={Boolean(sp.nuevo)}>
              <summary className="flex min-h-12 cursor-pointer items-center px-4 text-[15px] font-bold text-blue">
                + Añadir a un familiar
              </summary>
              <form action={addMember} className="flex flex-col gap-4 px-4 pb-4">
                <div className="grid grid-cols-2 gap-3">
                  <label className="label">Nombre<input className="input" name="first_name" required /></label>
                  <label className="label">Apellidos<input className="input" name="last_name" /></label>
                </div>
                <label className="label">Fecha de nacimiento<input className="input" name="birth_date" type="date" required /></label>
                <label className="flex min-h-11 items-center gap-3 text-[15px]">
                  <input type="checkbox" name="athlete" defaultChecked className="size-5 accent-blue" /> Entrena en el club
                </label>
                <label className="label">
                  Grupo
                  <select name="group_id" className="input" defaultValue="">
                    <option value="">Lo asigna la junta por edad</option>
                    {groups.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.name}
                        {g.birth_year_from ? ` (${g.birth_year_from}–${g.birth_year_to})` : ""}
                      </option>
                    ))}
                  </select>
                </label>
                <ConsentFields />
                <label className="flex items-start gap-3 text-[15px]">
                  <input type="checkbox" name="privacy" required className="mt-0.5 size-5 flex-none accent-blue" />
                  <span>Como su padre, madre o tutor/a, acepto la política de privacidad en su nombre.</span>
                </label>
                <button className="btn btn-primary" type="submit">Añadir</button>
              </form>
            </details>

            <section className="card flex flex-col gap-3 px-4 py-4">
              <h2 className="text-[15px] font-bold">Otro tutor (madre, padre…)</h2>
              {typeof sp.codigo === "string" ? (
                <>
                  <p className="text-sm text-muted">Pásale este código. Al crear su cuenta, que elija &quot;Tengo un código&quot;. Caduca en 14 días.</p>
                  <p className="rounded-xl bg-blue-light py-3 text-center font-display text-3xl font-bold tracking-[6px]">{sp.codigo}</p>
                  <a
                    className="btn btn-outline"
                    href={`https://wa.me/?text=${encodeURIComponent(`Únete a nuestra familia en la app del Triatlón Aranguren con este código: ${sp.codigo}`)}`}
                    target="_blank"
                    rel="noopener"
                  >
                    Enviar por WhatsApp
                  </a>
                </>
              ) : (
                <form action={createInvite}>
                  <p className="mb-3 text-sm text-muted">Puede tener su propia cuenta y ver e inscribir a los mismos hijos.</p>
                  <button className="btn btn-outline w-full" type="submit">Crear código de invitación</button>
                </form>
              )}
            </section>
          </>
        ) : null}

        <form action={signOut}>
          <button className="btn w-full text-muted" type="submit">Cerrar sesión</button>
        </form>
      </PageBody>
    </>
  );
}

