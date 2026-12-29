import { AuthShell, Notice } from "@/components/Brand";
import { updatePassword } from "../../(auth)/actions";
import { SubmitButton } from "@/components/SubmitButton";

export const metadata = { title: "Nueva contraseña" };

export default async function NuevaContrasenaPage({ searchParams }: PageProps<"/auth/nueva-contrasena">) {
  const { error } = await searchParams;
  return (
    <AuthShell title="Nueva contraseña">
      <form action={updatePassword} className="flex flex-col gap-4">
        {typeof error === "string" ? <Notice tone="error">{error}</Notice> : null}
        <label className="label">
          Nueva contraseña
          <input className="input" type="password" name="password" autoComplete="new-password" minLength={8} required />
        </label>
        <label className="label">
          Repítela
          <input className="input" type="password" name="password2" autoComplete="new-password" minLength={8} required />
        </label>
        <SubmitButton className="btn btn-primary">Guardar</SubmitButton>
      </form>
    </AuthShell>
  );
}
