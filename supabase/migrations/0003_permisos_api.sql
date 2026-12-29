-- Los proyectos nuevos de Supabase no abren las tablas a la app automáticamente.
-- Damos acceso a los usuarios con sesión iniciada; lo que cada uno puede ver o tocar
-- lo siguen decidiendo las reglas de privacidad (RLS) de cada tabla.
-- Solo se aplica si todas las tablas tienen RLS activo y alguna regla.
do $$
begin
  if exists (
    select 1 from pg_class c
    where c.relnamespace = 'public'::regnamespace and c.relkind = 'r'
      and (not c.relrowsecurity
           or not exists (select 1 from pg_policies p where p.schemaname = 'public' and p.tablename = c.relname))
  ) then
    raise exception 'Hay tablas sin reglas de privacidad, no se dan permisos';
  end if;
end $$;

grant usage on schema public to authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;
alter default privileges in schema public grant select, insert, update, delete on tables to authenticated;
alter default privileges in schema public grant usage, select on sequences to authenticated;
