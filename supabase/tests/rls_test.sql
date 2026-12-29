-- Pruebas de permisos. Cada bloque actúa como un usuario distinto.
\set ON_ERROR_STOP 1
\pset format unaligned
\pset tuples_only on

-- Usuarios de prueba
insert into auth.users values
  ('00000000-0000-0000-0000-00000000000a', 'presi@club.test'),
  ('00000000-0000-0000-0000-00000000000b', 'madre@familia1.test'),
  ('00000000-0000-0000-0000-00000000000c', 'padre@familia2.test'),
  ('00000000-0000-0000-0000-00000000000d', 'entrena@club.test'),
  ('00000000-0000-0000-0000-00000000000e', 'padre2@familia1.test');

insert into public.user_roles values ('00000000-0000-0000-0000-00000000000a', 'presidente');
insert into public.user_roles values ('00000000-0000-0000-0000-00000000000d', 'entrenador');
insert into public.coach_groups select '00000000-0000-0000-0000-00000000000d', id from public.groups where slug = 'pequenos';

create function pg_temp.as_user(u text) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claim.sub', u, false);
  execute 'set role authenticated';
end $$;

-- 1) Madre de la familia 1 se registra y añade dos hijos
select pg_temp.as_user('00000000-0000-0000-0000-00000000000b');
select 'alta familia 1: ' || (public.create_my_family('Maite', 'Goñi', '1985-03-02', '600000000', true,
  (select id from public.groups where slug = 'adultos')) is not null);
insert into public.people (family_id, first_name, last_name, birth_date, group_id)
  values ((select public.my_family_ids() limit 1), 'Ane', 'Goñi', '2016-05-01', (select id from public.groups where slug = 'pequenos')),
         ((select public.my_family_ids() limit 1), 'Unai', 'Goñi', '2010-02-01', (select id from public.groups where slug = 'mayores'));
insert into public.consents (person_id, kind, granted)
  select id, 'imagen_redes', true from public.people where first_name = 'Ane';
select 'familia 1 ve personas: ' || count(*) from public.people;
reset role;

-- 2) Padre de la familia 2 se registra
select set_config('test.fam1', (select id::text from public.families limit 1), false);
select pg_temp.as_user('00000000-0000-0000-0000-00000000000c');
select 'alta familia 2: ' || (public.create_my_family('Jon', 'Etxeberria', '1980-01-01', null, false, null) is not null);
insert into public.people (family_id, first_name, last_name, birth_date, group_id)
  values ((select public.my_family_ids() limit 1), 'Iker', 'Etxeberria', '2016-09-09', (select id from public.groups where slug = 'pequenos'));
select 'familia 2 ve personas (esperado 2): ' || count(*) from public.people;
select 'familia 2 NO ve a Ane (esperado 0): ' || count(*) from public.people where first_name = 'Ane';
-- intento de colar a alguien en otra familia
do $$ begin
  insert into public.people (family_id, first_name) values (current_setting('test.fam1')::uuid, 'Intruso');
  raise notice 'FALLO: se pudo insertar en otra familia';
exception when others then raise notice 'ok: no puede insertar en otra familia';
end $$;
-- intento de dar consentimiento por un niño de otra familia
do $$ begin
  insert into public.consents (person_id, kind, granted)
    values ((select id from public.people where first_name = 'Ane'), 'imagen_redes', false);
  raise notice 'FALLO: consentimiento ajeno aceptado';
exception when others then raise notice 'ok: no puede dar consentimientos ajenos';
end $$;
-- intento de hacerse presidente
do $$ begin
  insert into public.user_roles values ('00000000-0000-0000-0000-00000000000c', 'presidente');
  raise notice 'FALLO: se ha hecho presidente';
exception when others then raise notice 'ok: no puede darse roles';
end $$;
reset role;

-- 3) Entrenador de Pequeños: ve a Ane e Iker, no a Unai (Mayores)
select pg_temp.as_user('00000000-0000-0000-0000-00000000000d');
select 'entrenador ve (esperado Ane,Iker): ' || string_agg(first_name, ',' order by first_name) from public.people;
select 'entrenador ve autorizaciones de Ane: ' || count(*) from public.current_consents;
reset role;

-- 4) Presidencia genera entrenos y ve a todos
select pg_temp.as_user('00000000-0000-0000-0000-00000000000a');
select 'entrenos generados (semana): ' || public.generate_sessions('2027-01-11', '2027-01-17');
select 'presidente ve personas (esperado 5): ' || count(*) from public.people;
insert into public.events (kind, title, starts_at, registration_open, level)
  values ('evento', 'XIII Duatlón Valle de Aranguren', '2027-03-14 09:45+01', true, 'club');
insert into public.notices (title, body, audience) values ('Bienvenida', 'Ya tenemos app', 'todos');
reset role;

-- 5) El entrenador marca asistencia en su grupo, pero no en otro
select pg_temp.as_user('00000000-0000-0000-0000-00000000000d');
insert into public.attendance (session_id, person_id, present)
  select s.id, p.id, true from public.sessions s join public.groups g on g.id = s.group_id and g.slug = 'pequenos'
  join public.people p on p.first_name = 'Ane' order by s.starts_at limit 1;
select 'asistencia guardada: ' || count(*) from public.attendance;
do $$ begin
  insert into public.attendance (session_id, person_id, present)
    select s.id, (select id from public.people where first_name = 'Ane'), true
    from public.sessions s join public.groups g on g.id = s.group_id and g.slug = 'mayores' limit 1;
  raise notice 'FALLO: asistencia en grupo ajeno';
exception when others then raise notice 'ok: no puede pasar lista en otro grupo';
end $$;
-- el entrenador no puede enviar avisos a todo el club
do $$ begin
  insert into public.notices (title, body, audience) values ('x', 'y', 'todos');
  raise notice 'FALLO: entrenador envió aviso general';
exception when others then raise notice 'ok: entrenador no puede avisar a todo el club';
end $$;
insert into public.notices (title, body, audience, group_ids)
  values ('Natación cancelada', 'Piscina cerrada', 'grupos', array[(select id from public.groups where slug = 'pequenos')]);
reset role;

-- 6) Familia 2 inscribe a Iker, ve el aviso de su grupo y no inscribe a Ane
select pg_temp.as_user('00000000-0000-0000-0000-00000000000c');
insert into public.registrations (event_id, person_id)
  select e.id, p.id from public.events e, public.people p where p.first_name = 'Iker';
select 'familia 2 inscripciones: ' || count(*) from public.registrations;
select 'familia 2 ve avisos (esperado 2): ' || count(*) from public.notices;
do $$ begin
  insert into public.registrations (event_id, person_id)
    select e.id, (select id from public.people where first_name = 'Ane') from public.events e;
  raise notice 'FALLO: inscribió a un niño ajeno';
exception when others then raise notice 'ok: no puede inscribir a niños de otra familia';
end $$;
reset role;

-- 7) Segundo tutor se une con código
select pg_temp.as_user('00000000-0000-0000-0000-00000000000b');
insert into public.family_invites (family_id) select public.my_family_ids() limit 1;
select 'código creado: ' || (count(*) = 1) from public.family_invites;
reset role;
select set_config('test.code', (select code from public.family_invites limit 1), false);
select pg_temp.as_user('00000000-0000-0000-0000-00000000000e');
select 'segundo tutor unido: ' || (public.join_family(current_setting('test.code'), 'Mikel', 'Goñi', null) is not null);
select 'segundo tutor ve a sus hijos (esperado Ane,Maite,Mikel,Unai): ' || string_agg(first_name, ',' order by first_name) from public.people;
reset role;

-- 8) Unai (16 años) con cuenta propia puede autorizar su imagen; Ane (10) no
insert into auth.users values ('00000000-0000-0000-0000-0000000000f1', 'unai@test');
insert into auth.users values ('00000000-0000-0000-0000-0000000000f2', 'ane@test');
update public.people set user_id = '00000000-0000-0000-0000-0000000000f1' where first_name = 'Unai';
update public.people set user_id = '00000000-0000-0000-0000-0000000000f2' where first_name = 'Ane';
select pg_temp.as_user('00000000-0000-0000-0000-0000000000f1');
insert into public.consents (person_id, kind, granted) select id, 'imagen_redes', true from public.people where first_name = 'Unai';
select 'Unai ve personas (esperado solo él): ' || string_agg(first_name, ',') from public.people;
reset role;
select pg_temp.as_user('00000000-0000-0000-0000-0000000000f2');
do $$ begin
  insert into public.consents (person_id, kind, granted) select id, 'imagen_redes', true from public.people where first_name = 'Ane';
  raise notice 'FALLO: menor de 14 dio su consentimiento';
exception when others then raise notice 'ok: menor de 14 no puede consentir por sí mismo';
end $$;
reset role;
select 'FIN';
