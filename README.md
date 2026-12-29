# App del club · Triatlón Valle de Aranguren

Aplicación web instalable (PWA) del club: familias y perfiles, calendario de entrenos y carreras,
inscripciones, autorizaciones de imagen, avisos y panel de la junta.

- **Código**: Next.js (App Router) + TypeScript + Tailwind.
- **Datos y cuentas**: Supabase (Postgres con seguridad por filas). Región en la UE.
- **Publicación**: Vercel, conectado a este repositorio (cada cambio se publica solo).

## Puesta en marcha

1. En Supabase, abre *SQL Editor* y ejecuta, en orden, los archivos de `supabase/migrations/`.
2. En *Authentication › URL Configuration*, pon la dirección de la app como *Site URL* y añade
   `https://<tu-dominio>/auth/confirm` a *Redirect URLs*.
3. En Vercel, importa el repositorio y añade las variables de `.env.example`
   (están en Supabase › *Project Settings › API*).
4. Regístrate en la app y, desde el SQL Editor, date el rol de presidencia:
   `insert into user_roles (user_id, role) select id, 'presidente' from auth.users where email = 'TU_EMAIL';`

## Permisos (resumen)

| Quién | Qué ve y qué puede hacer |
|---|---|
| Familia (tutores) | Sus personas, sus entrenos, inscripciones y autorizaciones |
| Deportista con cuenta propia (14+) | Su perfil, su calendario, sus inscripciones y su autorización de imagen |
| Entrenador | Las personas de sus grupos, pasar lista, cancelar o mover entrenos, avisar a sus grupos |
| Junta | Lo que le den sus permisos: eventos, inscritos, avisos, socios, entrenos… |
| Presidencia | Todo, y da o quita roles |

Las pruebas de permisos están en `supabase/tests/rls_test.sql` (se ejecutan en un Postgres local).
