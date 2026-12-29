import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthShell, Notice } from "@/components/Brand";
import { ConsentFields } from "@/components/ConsentFields";
import { getContext } from "@/lib/club";
import { createFamily, joinFamily } from "./actions";
import { SubmitButton } from "@/components/SubmitButton";

export const metadata = { title: "Bienvenida" };

export default async function BienvenidaPage({ searchParams }: PageProps<"/bienvenida">) {
  const { me } = await getContext({ requireProfile: false });
  if (me) redirect("/");
  const { error, modo } = await searchParams;
  const conCodigo = modo === "codigo";

  return (
    <AuthShell
      title="Bienvenida al club"
      subtitle={conCodigo ? "Únete a la familia con el código que te han pasado" : "Primero, cuéntanos quién eres"}
    >
      <div className="mb-5 grid grid-cols-2 gap-1 rounded-xl bg-bg p-1">
        <Link
          href="/bienvenida"
          aria-current={!conCodigo ? "page" : undefined}
          className={`flex min-h-11 items-center justify-center rounded-lg text-[15px] font-bold ${!conCodigo ? "bg-white text-navy shadow-sm" : "text-muted"}`}
        >
          Soy nuevo/a
        </Link>
        <Link
          href="/bienvenida?modo=codigo"
          aria-current={conCodigo ? "page" : undefined}
          className={`flex min-h-11 items-center justify-center rounded-lg text-[15px] font-bold ${conCodigo ? "bg-white text-navy shadow-sm" : "text-muted"}`}
        >
          Tengo un código
        </Link>
      </div>

      {typeof error === "string" ? <div className="mb-4"><Notice tone="error">{error}</Notice></div> : null}

      {conCodigo ? (
        <form action={joinFamily} className="flex flex-col gap-4">
          <p className="text-[15px] text-muted">
            Si tu pareja ya ha dado de alta a la familia, pídele el código desde su pantalla de Familia.
          </p>
          <label className="label">
            Código de familia
            <input className="input uppercase tracking-widest" name="code" required autoComplete="off" />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="label">Nombre<input className="input" name="first_name" required autoComplete="given-name" /></label>
            <label className="label">Apellidos<input className="input" name="last_name" required autoComplete="family-name" /></label>
          </div>
          <label className="label">Teléfono<input className="input" name="phone" type="tel" autoComplete="tel" /></label>
          <PrivacyCheck />
          <SubmitButton className="btn btn-primary">Unirme a la familia</SubmitButton>
        </form>
      ) : (
        <form action={createFamily} className="flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-3">
            <label className="label">Nombre<input className="input" name="first_name" required autoComplete="given-name" /></label>
            <label className="label">Apellidos<input className="input" name="last_name" required autoComplete="family-name" /></label>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <label className="label">Fecha de nacimiento<input className="input" name="birth_date" type="date" /></label>
            <label className="label">Teléfono<input className="input" name="phone" type="tel" autoComplete="tel" /></label>
          </div>
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-1 text-sm font-semibold">¿Entrenas tú en el club?</legend>
            <label className="flex min-h-11 items-center gap-3 rounded-xl border border-line px-3 text-[15px]">
              <input type="radio" name="athlete" value="si" className="size-5 accent-blue" defaultChecked /> Sí, en el grupo de adultos
            </label>
            <label className="flex min-h-11 items-center gap-3 rounded-xl border border-line px-3 text-[15px]">
              <input type="radio" name="athlete" value="no" className="size-5 accent-blue" /> No, solo mis hijos
            </label>
          </fieldset>
          <ConsentFields />
          <PrivacyCheck />
          <SubmitButton className="btn btn-primary">Continuar</SubmitButton>
          <p className="text-center text-[13px] text-muted">En el siguiente paso podrás añadir a tus hijos.</p>
        </form>
      )}
    </AuthShell>
  );
}

function PrivacyCheck() {
  return (
    <label className="flex items-start gap-3 text-[15px]">
      <input type="checkbox" name="privacy" required className="mt-0.5 size-5 flex-none accent-blue" />
      <span>
        He leído y acepto la{" "}
        <Link href="/privacidad" target="_blank" className="font-semibold text-blue underline">política de privacidad</Link>{" "}
        del club.
      </span>
    </label>
  );
}
