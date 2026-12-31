-- Pruebas de nombrar entrenadores y junta. Cada bloque actúa como un usuario distinto.
-- Se ejecuta en un Postgres local, después de supabase_stub.sql y las migraciones 0001 y 0002.
\set ON_ERROR_STOP 1
\pset format unaligned
\pset tuples_only on

insert into auth.users values
  ('00000000-0000-0000-0000-00000000000a', 'presi@club.test'),
  ('00000000-0000-0000-0000-00000000000b', 'socia@club.test'),
  ('00000000-0000-0000-0000-00000000000c', 'otro@club.test');
insert into public.user_roles values ('00000000-0000-0000-0000-00000000000a', 'presidente');

create function pg_temp.as_user(u text) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claim.sub', u, false);
  execute 'set role authenticated';
end $$;

select pg_temp.as_user('00000000-0000-0000-0000-00000000000c');
select 'alta otro: ' || (public.create_my_family('Iker', 'Otro', '1980-01-01', null, true, (select id from public.groups where slug = 'adultos')) is not null);
reset role;
select pg_temp.as_user('00000000-0000-0000-0000-00000000000b');
select 'alta socia: ' || (public.create_my_family('Ane', 'Socia', '1980-01-01', null, false, null) is not null);
select 'socia sin papel ve (esperado 1): ' || count(*) from public.people;
do $$ begin
  insert into public.user_roles values (auth.uid(), 'junta');
  raise notice 'FALLO: una socia se ha dado un papel';
exception when insufficient_privilege then raise notice 'ok: una socia no puede darse papeles'; end $$;
do $$ begin
  insert into public.coach_groups select auth.uid(), id from public.groups limit 1;
  raise notice 'FALLO: una socia se ha asignado un grupo';
exception when insufficient_privilege then raise notice 'ok: una socia no puede asignarse grupos'; end $$;
reset role;

-- Presidencia la nombra entrenadora de adultos (dos veces: guardar otra vez no falla)
select pg_temp.as_user('00000000-0000-0000-0000-00000000000a');
insert into public.user_roles values ('00000000-0000-0000-0000-00000000000b', 'entrenador') on conflict do nothing;
insert into public.user_roles values ('00000000-0000-0000-0000-00000000000b', 'entrenador') on conflict do nothing;
insert into public.coach_groups select '00000000-0000-0000-0000-00000000000b', id from public.groups where slug = 'adultos' on conflict do nothing;
reset role;
select pg_temp.as_user('00000000-0000-0000-0000-00000000000b');
select 'entrenadora ve (esperado 2): ' || count(*) from public.people;
reset role;

-- Presidencia le quita lo de entrenadora y la pone en la junta con permiso de avisos
select pg_temp.as_user('00000000-0000-0000-0000-00000000000a');
delete from public.coach_groups where user_id = '00000000-0000-0000-0000-00000000000b';
delete from public.user_roles where user_id = '00000000-0000-0000-0000-00000000000b' and role = 'entrenador';
reset role;
select pg_temp.as_user('00000000-0000-0000-0000-00000000000b');
select 'sin papel vuelve a ver (esperado 1): ' || count(*) from public.people;
reset role;
select pg_temp.as_user('00000000-0000-0000-0000-00000000000a');
insert into public.user_roles values ('00000000-0000-0000-0000-00000000000b', 'junta');
insert into public.board_permissions values ('00000000-0000-0000-0000-00000000000b', 'avisos');
reset role;

select pg_temp.as_user('00000000-0000-0000-0000-00000000000b');
insert into public.notices (title, body, audience) values ('Hola', 'Aviso', 'todos');
select 'junta con permiso envía avisos: ok';
do $$ begin
  insert into public.events (kind, title, starts_at) values ('evento', 'X', now());
  raise notice 'FALLO: junta sin permiso crea eventos';
exception when insufficient_privilege then raise notice 'ok: junta sin permiso no crea eventos'; end $$;
do $$ begin
  insert into public.user_roles values ('00000000-0000-0000-0000-00000000000c', 'junta');
  raise notice 'FALLO: la junta nombra a otros';
exception when insufficient_privilege then raise notice 'ok: la junta no puede nombrar a nadie'; end $$;
do $$ begin
  insert into public.board_permissions values (auth.uid(), 'eventos');
  raise notice 'FALLO: la junta se da permisos';
exception when insufficient_privilege then raise notice 'ok: la junta no puede darse permisos'; end $$;
delete from public.user_roles where role = 'presidente';
reset role;
select 'presidencia sigue (esperado 1): ' || count(*) from public.user_roles where role = 'presidente';
select 'FIN';
