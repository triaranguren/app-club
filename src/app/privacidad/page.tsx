import Link from "next/link";
import { AuthShell } from "@/components/Brand";

export const metadata = { title: "Política de privacidad" };

// TEXTO PROVISIONAL: la junta debe revisarlo (idealmente con asesoramiento) antes de abrir la app.
export default function PrivacidadPage() {
  return (
    <AuthShell title="Privacidad" subtitle="Cómo tratamos tus datos y los de tu familia">
      <div className="flex flex-col gap-3 text-[15px] leading-relaxed">
        <p className="rounded-xl bg-orange-light px-3 py-2 font-semibold text-orange-dark">
          Texto provisional, pendiente de revisión por la junta.
        </p>
        <p><strong>Responsable:</strong> Club Deportivo Triatlón Valle de Aranguren. Contacto: [EMAIL DEL CLUB].</p>
        <p><strong>Para qué:</strong> gestionar la actividad del club (entrenamientos, inscripciones, licencias, avisos y comunicación con las familias).</p>
        <p><strong>Qué datos:</strong> nombre, fecha de nacimiento, contacto, grupo de entrenamiento, licencia, asistencia, inscripciones y autorizaciones de imagen.</p>
        <p><strong>Menores:</strong> los datos de menores de 14 años los aporta y gestiona su padre, madre o tutor legal. A partir de 14 años, el propio deportista puede dar su consentimiento.</p>
        <p><strong>Imágenes:</strong> solo publicamos fotos o vídeos en los canales que cada persona haya autorizado, y se puede retirar el permiso en cualquier momento desde la app.</p>
        <p><strong>Con quién se comparten:</strong> con la Federación cuando haga falta tramitar licencias o inscripciones, y con los proveedores técnicos que alojan la app, dentro de la Unión Europea.</p>
        <p><strong>Tus derechos:</strong> acceso, rectificación, supresión, oposición, limitación y portabilidad, escribiendo a [EMAIL DEL CLUB]. También puedes reclamar ante la Agencia Española de Protección de Datos.</p>
        <Link href="/" className="btn btn-outline mt-2">Volver</Link>
      </div>
    </AuthShell>
  );
}
