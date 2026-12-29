import Link from "next/link";
import { AuthShell, Notice } from "@/components/Brand";
import { signIn } from "../actions";
import { SubmitButton } from "@/components/SubmitButton";

export const metadata = { title: "Entrar" };

export default async function EntrarPage({ searchParams }: PageProps<"/entrar">) {
  const { error, ok } = await searchParams;
  return (
    <AuthShell title="Hola de nuevo" subtitle="Entra con tu email y contraseña">
      <form action={signIn} className="flex flex-col gap-4">
        {typeof error === "string" ? <Notice tone="error">{error}</Notice> : null}
        {typeof ok === "string" ? <Notice tone="ok">{ok}</Notice> : null}
        <label className="label">
          Email
          <input className="input" type="email" name="email" autoComplete="email" required />
        </label>
        <label className="label">
          Contraseña
          <input className="input" type="password" name="password" autoComplete="current-password" required />
        </label>
        <SubmitButton className="btn btn-primary mt-1">Entrar</SubmitButton>
        <Link href="/recuperar" className="text-center text-[15px] font-semibold text-blue">
          He olvidado mi contraseña
        </Link>
      </form>
      <div className="mt-5 border-t border-line-soft pt-5 text-center text-[15px] text-muted">
        ¿Primera vez?{" "}
        <Link href="/registro" className="font-bold text-blue">
          Crea tu cuenta
        </Link>
      </div>
    </AuthShell>
  );
}
