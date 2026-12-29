import Link from "next/link";
import { AuthShell, Notice } from "@/components/Brand";
import { requestReset } from "../actions";
import { SubmitButton } from "@/components/SubmitButton";

export const metadata = { title: "Recuperar contraseña" };

export default async function RecuperarPage({ searchParams }: PageProps<"/recuperar">) {
  const { ok, error } = await searchParams;
  return (
    <AuthShell title="Recuperar contraseña" subtitle="Te mandamos un enlace para crear una nueva">
      {ok ? (
        <div className="flex flex-col gap-4">
          <Notice tone="ok">Si ese email tiene cuenta, te llegará un enlace en unos minutos.</Notice>
          <Link href="/entrar" className="btn btn-outline">Volver a entrar</Link>
        </div>
      ) : (
        <form action={requestReset} className="flex flex-col gap-4">
          {typeof error === "string" ? <Notice tone="error">{error}</Notice> : null}
          <label className="label">
            Email
            <input className="input" type="email" name="email" autoComplete="email" required />
          </label>
          <SubmitButton className="btn btn-primary">Enviar enlace</SubmitButton>
          <Link href="/entrar" className="text-center text-[15px] font-semibold text-blue">Volver</Link>
        </form>
      )}
    </AuthShell>
  );
}
