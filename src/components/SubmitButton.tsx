"use client";

import { useFormStatus } from "react-dom";

// Botón de enviar que reacciona al instante: se marca, muestra un circulito
// y no se puede pulsar dos veces mientras se guarda.
export function SubmitButton({
  children,
  className = "btn btn-primary",
  pendingText,
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { pendingText?: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" {...rest} disabled={pending || rest.disabled} aria-busy={pending} className={className}>
      {pending ? <span className="spinner" aria-hidden /> : null}
      {pending && pendingText ? pendingText : children}
    </button>
  );
}
