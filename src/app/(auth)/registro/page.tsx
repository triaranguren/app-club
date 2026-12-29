import Link from "next/link";
import { AuthShell, Notice } from "@/components/Brand";
import { signUp } from "../actions";
import { SubmitButton } from "@/components/SubmitButton";

export const metadata = { title: "Crear cuenta" };

export default async function RegistroPage({ searchParams }: PageProps<"/registro">) {
  const { error, ok } = await searchParams;
  if (ok) {
    return (
      <AuthShell title="Revisa tu correo" subtitle="Te hemos enviado un enlace para confirmar tu email">
        <div className="flex flex-col gap-4 text-[15px] leading-relaxed">
          <p>Abre el email y pulsa el enlace. Después podrás completar tu perfil y añadir a tu familia.</p>
          <p className="text-muted">Si no te llega en unos minutos, mira en la carpeta de spam.</p>
          <Link href="/entrar" className="btn btn-outline">Volver a entrar</Link>
        </div>
      </AuthShell>
    );
  }
  return (
    <AuthShell title="Crea tu cuenta" subtitle="Una cuenta por adulto. Los hijos se añaden después.">
      <form action={signUp} className="flex flex-col gap-4">
        {typeof error === "string" ? <Notice tone="error">{error}</Notice> : null}
        <label className="label">
          Email
          <input className="input" type="email" name="email" autoComplete="email" required />
        </label>
        <label className="label">
          <span>
            Contraseña <span className="font-normal text-muted">(mínimo 8 caracteres)</span>
          </span>
          <input className="input" type="password" name="password" autoComplete="new-password" minLength={8} required />
        </label>
        <label className="label">
          Repite la contraseña
          <input className="input" type="password" name="password2" autoComplete="new-password" minLength={8} required />
        </label>
        <SubmitButton className="btn btn-primary mt-1">Crear cuenta</SubmitButton>
      </form>
      <div className="mt-5 border-t border-line-soft pt-5 text-center text-[15px] text-muted">
        ¿Ya tienes cuenta?{" "}
        <Link href="/entrar" className="font-bold text-blue">Entra</Link>
      </div>
    </AuthShell>
  );
}
