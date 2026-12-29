-- =====================================================================
-- App del club · Triatlón Valle de Aranguren
-- Esquema inicial (fase 1): familias, personas, roles, grupos, entrenos,
-- asistencia, eventos e inscripciones, autorizaciones y avisos.
-- Cada tabla lleva seguridad por filas (RLS): cada familia ve lo suyo,
-- los entrenadores ven sus grupos y la junta ve todo según sus permisos.
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------
-- Tipos
-- ---------------------------------------------------------------------
create type public.app_role as enum ('presidente', 'junta', 'entrenador');
create type public.consent_kind as enum ('privacidad', 'imagen_redes', 'imagen_web', 'imagen_prensa');
create type public.session_status as enum ('programado', 'cancelado', 'cambiado');
create type public.event_kind as enum ('evento', 'carrera', 'quedada');

-- ---------------------------------------------------------------------
-- Grupos de entrenamiento
-- ---------------------------------------------------------------------
create table public.groups (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  section text not null check (section in ('escuela', 'adultos')),
  birth_year_from int,
  birth_year_to int,
  sort int not null default 0
);

-- ---------------------------------------------------------------------
-- Familias y personas
-- ---------------------------------------------------------------------
create table public.families (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_at timestamptz not null default now()
);

-- Cuentas que gestionan una familia (tutores y adultos)
create table public.family_members (
  family_id uuid not null references public.families on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  created_at timestamptz not null default now(),
  primary key (family_id, user_id)
);

-- Cada persona del club (adulto o menor), deportista o no
create table public.people (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families on delete cascade,
  user_id uuid unique references auth.users on delete set null, -- su propia cuenta, si la tiene
  first_name text not null check (length(trim(first_name)) > 0),
  last_name text not null default '',
  birth_date date,
  is_athlete boolean not null default true,
  group_id uuid references public.groups on delete set null,
  phone text,
  email text,
  license_number text,
  license_valid_until date,
  emergency_contact_name text,
  emergency_contact_phone text,
  created_at timestamptz not null default now()
);
create index on public.people (family_id);
create index on public.people (group_id);

-- ---------------------------------------------------------------------
-- Roles y permisos
-- ---------------------------------------------------------------------
create table public.user_roles (
  user_id uuid not null references auth.users on delete cascade,
  role public.app_role not null,
  primary key (user_id, role)
);

-- Permisos sueltos para miembros de la junta (la presidencia los tiene todos)
create table public.board_permissions (
  user_id uuid not null references auth.users on delete cascade,
  permission text not null check (permission in
    ('eventos', 'inscritos', 'exportar', 'autorizaciones', 'avisos', 'socios', 'entrenos')),
  primary key (user_id, permission)
);

create table public.coach_groups (
  user_id uuid not null references auth.users on delete cascade,
  group_id uuid not null references public.groups on delete cascade,
  primary key (user_id, group_id)
);

-- ---------------------------------------------------------------------
-- Autorizaciones (historial: nunca se borra, la última manda)
-- ---------------------------------------------------------------------
create table public.consents (
  id uuid primary key default gen_random_uuid(),
  person_id uuid not null references public.people on delete cascade,
  kind public.consent_kind not null,
  granted boolean not null,
  given_by uuid not null default auth.uid() references auth.users,
  created_at timestamptz not null default now()
);
create index on public.consents (person_id, kind, created_at desc);

-- ---------------------------------------------------------------------
-- Horarios y entrenos
-- ---------------------------------------------------------------------
create table public.schedule_slots (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups on delete cascade,
  weekday smallint not null check (weekday between 1 and 7), -- 1 = lunes
  starts time not null,
  ends time not null,
  discipline text not null,
  place text not null default 'Polideportivo de Mutilva'
);

create table public.sessions (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups on delete cascade,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  discipline text not null,
  place text not null default 'Polideportivo de Mutilva',
  status public.session_status not null default 'programado',
  note text,
  updated_by uuid references auth.users,
  updated_at timestamptz,
  unique (group_id, starts_at, discipline)
);
create index on public.sessions (starts_at);

create table public.attendance (
  session_id uuid not null references public.sessions on delete cascade,
  person_id uuid not null references public.people on delete cascade,
  present boolean not null,
  marked_by uuid not null default auth.uid() references auth.users,
  marked_at timestamptz not null default now(),
  primary key (session_id, person_id)
);

-- ---------------------------------------------------------------------
-- Eventos, carreras y quedadas
-- ---------------------------------------------------------------------
create table public.events (
  id uuid primary key default gen_random_uuid(),
  kind public.event_kind not null,
  title text not null,
  description text,
  starts_at timestamptz not null,
  ends_at timestamptz,
  place text,
  level text check (level in ('club', 'navarra', 'espana', 'escuela')),
  registration_open boolean not null default false,
  registration_closes_at timestamptz,
  allow_volunteers boolean not null default false,
  created_by uuid not null default auth.uid() references auth.users,
  created_at timestamptz not null default now()
);
create index on public.events (starts_at);

create table public.registrations (
  event_id uuid not null references public.events on delete cascade,
  person_id uuid not null references public.people on delete cascade,
  volunteer boolean not null default false,
  registered_by uuid not null default auth.uid() references auth.users,
  created_at timestamptz not null default now(),
  primary key (event_id, person_id)
);

-- ---------------------------------------------------------------------
-- Avisos
-- ---------------------------------------------------------------------
create table public.notices (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text not null,
  audience text not null check (audience in ('todos', 'grupos', 'evento')),
  group_ids uuid[] not null default '{}',
  event_id uuid references public.events on delete cascade,
  send_at timestamptz not null default now(),
  created_by uuid not null default auth.uid() references auth.users,
  created_at timestamptz not null default now()
);
create index on public.notices (send_at desc);

create table public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now()
);

-- =====================================================================
-- Funciones auxiliares de permisos (security definer, sin recursión RLS)
-- =====================================================================
create or replace function public.is_president() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from user_roles where user_id = auth.uid() and role = 'presidente');
$$;

create or replace function public.is_board() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from user_roles where user_id = auth.uid() and role in ('presidente', 'junta'));
$$;

create or replace function public.has_perm(p text) returns boolean
language sql stable security definer set search_path = public as $$
  select public.is_president()
      or (public.is_board() and exists (select 1 from board_permissions where user_id = auth.uid() and permission = p));
$$;

create or replace function public.my_family_ids() returns setof uuid
language sql stable security definer set search_path = public as $$
  select family_id from family_members where user_id = auth.uid();
$$;

-- Puede gestionar a la persona: tutor de su familia o la propia persona
create or replace function public.can_manage_person(pid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from people p
    where p.id = pid
      and (p.user_id = auth.uid()
           or p.family_id in (select family_id from family_members where user_id = auth.uid()))
  );
$$;

create or replace function public.coaches_person(pid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from people p join coach_groups c on c.group_id = p.group_id
    where p.id = pid and c.user_id = auth.uid()
  );
$$;

create or replace function public.coaches_group(gid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from coach_groups where group_id = gid and user_id = auth.uid());
$$;

create or replace function public.can_view_person(pid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.can_manage_person(pid) or public.coaches_person(pid) or public.is_board();
$$;

-- ¿Puede esta cuenta dar consentimientos para esta persona?
-- Los tutores siempre; la propia persona solo si tiene 14 años o más.
create or replace function public.can_consent(pid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from people p
    where p.id = pid
      and (
        p.family_id in (select family_id from family_members where user_id = auth.uid())
        or (p.user_id = auth.uid()
            and (p.birth_date is null or p.birth_date <= (current_date - interval '14 years')))
      )
  );
$$;

-- Grupos de las personas que gestiono (para avisos y calendario)
create or replace function public.my_group_ids() returns setof uuid
language sql stable security definer set search_path = public as $$
  select distinct p.group_id from people p
  where p.group_id is not null
    and (p.user_id = auth.uid()
         or p.family_id in (select family_id from family_members where user_id = auth.uid()));
$$;

-- =====================================================================
-- Vista: autorización vigente (la más reciente de cada tipo)
-- =====================================================================
create view public.current_consents with (security_invoker = true) as
  select distinct on (person_id, kind) person_id, kind, granted, given_by, created_at
  from public.consents
  order by person_id, kind, created_at desc;

-- =====================================================================
-- Seguridad por filas
-- =====================================================================
alter table public.groups enable row level security;
alter table public.families enable row level security;
alter table public.family_members enable row level security;
alter table public.people enable row level security;
alter table public.user_roles enable row level security;
alter table public.board_permissions enable row level security;
alter table public.coach_groups enable row level security;
alter table public.consents enable row level security;
alter table public.schedule_slots enable row level security;
alter table public.sessions enable row level security;
alter table public.attendance enable row level security;
alter table public.events enable row level security;
alter table public.registrations enable row level security;
alter table public.notices enable row level security;
alter table public.push_subscriptions enable row level security;

-- Grupos: todos los usuarios los ven; los cambia quien gestiona entrenos
create policy groups_read on public.groups for select to authenticated using (true);
create policy groups_write on public.groups for all to authenticated
  using (public.has_perm('entrenos')) with check (public.has_perm('entrenos'));

-- Familias
create policy families_read on public.families for select to authenticated
  using (id in (select public.my_family_ids()) or public.is_board());
create policy families_update on public.families for update to authenticated
  using (id in (select public.my_family_ids())) with check (id in (select public.my_family_ids()));

-- Miembros de familia (las altas se hacen con funciones, ver abajo)
create policy family_members_read on public.family_members for select to authenticated
  using (family_id in (select public.my_family_ids()) or public.is_board());

-- Personas
create policy people_read on public.people for select to authenticated
  using (public.can_view_person(id));
create policy people_insert on public.people for insert to authenticated
  with check (family_id in (select public.my_family_ids()) or public.has_perm('socios'));
create policy people_update on public.people for update to authenticated
  using (public.can_manage_person(id) or public.has_perm('socios'))
  with check (family_id in (select public.my_family_ids()) or public.has_perm('socios')
              or (user_id = auth.uid()));
create policy people_delete on public.people for delete to authenticated
  using (family_id in (select public.my_family_ids()) or public.has_perm('socios'));

-- Roles: cada uno ve los suyos, la junta los ve todos; solo presidencia los cambia
create policy roles_read on public.user_roles for select to authenticated
  using (user_id = auth.uid() or public.is_board());
create policy roles_write on public.user_roles for all to authenticated
  using (public.is_president()) with check (public.is_president());

create policy perms_read on public.board_permissions for select to authenticated
  using (user_id = auth.uid() or public.is_board());
create policy perms_write on public.board_permissions for all to authenticated
  using (public.is_president()) with check (public.is_president());

create policy coach_groups_read on public.coach_groups for select to authenticated using (true);
create policy coach_groups_write on public.coach_groups for all to authenticated
  using (public.is_president()) with check (public.is_president());

-- Autorizaciones: solo se añaden (historial), nunca se editan ni borran
create policy consents_read on public.consents for select to authenticated
  using (public.can_view_person(person_id));
create policy consents_insert on public.consents for insert to authenticated
  with check (public.can_consent(person_id) and given_by = auth.uid());

-- Horarios y entrenos
create policy slots_read on public.schedule_slots for select to authenticated using (true);
create policy slots_write on public.schedule_slots for all to authenticated
  using (public.has_perm('entrenos')) with check (public.has_perm('entrenos'));

create policy sessions_read on public.sessions for select to authenticated using (true);
create policy sessions_insert on public.sessions for insert to authenticated
  with check (public.has_perm('entrenos') or public.coaches_group(group_id));
create policy sessions_update on public.sessions for update to authenticated
  using (public.has_perm('entrenos') or public.coaches_group(group_id))
  with check (public.has_perm('entrenos') or public.coaches_group(group_id));
create policy sessions_delete on public.sessions for delete to authenticated
  using (public.has_perm('entrenos'));

-- Asistencia: la ven la familia, el entrenador del grupo y la junta
create policy attendance_read on public.attendance for select to authenticated
  using (public.can_manage_person(person_id) or public.coaches_person(person_id) or public.is_board());
create policy attendance_write on public.attendance for all to authenticated
  using (public.has_perm('entrenos')
         or exists (select 1 from public.sessions s where s.id = session_id and public.coaches_group(s.group_id)))
  with check (public.has_perm('entrenos')
         or exists (select 1 from public.sessions s where s.id = session_id and public.coaches_group(s.group_id)));

-- Eventos: todos los ven; la junta crea eventos y carreras; cualquiera propone quedadas
create policy events_read on public.events for select to authenticated using (true);
create policy events_insert on public.events for insert to authenticated
  with check (public.has_perm('eventos') or (kind = 'quedada' and created_by = auth.uid()));
create policy events_update on public.events for update to authenticated
  using (public.has_perm('eventos') or (kind = 'quedada' and created_by = auth.uid()))
  with check (public.has_perm('eventos') or (kind = 'quedada' and created_by = auth.uid()));
create policy events_delete on public.events for delete to authenticated
  using (public.has_perm('eventos') or (kind = 'quedada' and created_by = auth.uid()));

-- Inscripciones
-- En carreras y quedadas todo el club ve quién va; en eventos, solo la familia,
-- los entrenadores del deportista y la junta con permiso.
create policy registrations_read on public.registrations for select to authenticated
  using (
    public.can_view_person(person_id)
    or public.has_perm('inscritos')
    or exists (select 1 from public.events e where e.id = event_id and e.kind in ('carrera', 'quedada'))
  );
create policy registrations_insert on public.registrations for insert to authenticated
  with check (
    public.can_manage_person(person_id)
    and registered_by = auth.uid()
    and exists (
      select 1 from public.events e
      where e.id = event_id
        and (e.kind in ('carrera', 'quedada')
             or (e.registration_open and (e.registration_closes_at is null or e.registration_closes_at > now())))
    )
  );
create policy registrations_update on public.registrations for update to authenticated
  using (public.can_manage_person(person_id)) with check (public.can_manage_person(person_id));
create policy registrations_delete on public.registrations for delete to authenticated
  using (public.can_manage_person(person_id) or public.has_perm('inscritos'));

-- Avisos: cada uno ve los que le tocan
create policy notices_read on public.notices for select to authenticated
  using (
    send_at <= now() and (
      audience = 'todos'
      or (audience = 'grupos' and group_ids && array(select public.my_group_ids()))
      or (audience = 'evento' and exists (
            select 1 from public.registrations r
            where r.event_id = notices.event_id and public.can_manage_person(r.person_id)))
    )
    or created_by = auth.uid()
    or public.has_perm('avisos')
  );
create policy notices_insert on public.notices for insert to authenticated
  with check (
    created_by = auth.uid() and (
      public.has_perm('avisos')
      or (audience = 'grupos' and cardinality(group_ids) > 0
          and group_ids <@ array(select group_id from public.coach_groups where user_id = auth.uid()))
    )
  );
create policy notices_delete on public.notices for delete to authenticated
  using (created_by = auth.uid() or public.has_perm('avisos'));

-- Suscripciones a notificaciones: cada uno las suyas
create policy push_own on public.push_subscriptions for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- =====================================================================
-- Funciones de alta (security definer, comprueban quién llama)
-- =====================================================================

-- Alta de una familia nueva con la persona que se registra
create or replace function public.create_my_family(
  p_first_name text,
  p_last_name text,
  p_birth_date date,
  p_phone text,
  p_is_athlete boolean,
  p_group_id uuid
) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_family uuid;
  v_person uuid;
begin
  if v_uid is null then
    raise exception 'Hace falta iniciar sesión';
  end if;
  if exists (select 1 from people where user_id = v_uid) then
    raise exception 'Esta cuenta ya tiene un perfil';
  end if;

  insert into families (name) values (trim(p_last_name)) returning id into v_family;
  insert into family_members (family_id, user_id) values (v_family, v_uid);
  insert into people (family_id, user_id, first_name, last_name, birth_date, phone, email, is_athlete, group_id)
  values (v_family, v_uid, trim(p_first_name), trim(p_last_name), p_birth_date, p_phone,
          (select email from auth.users where id = v_uid), p_is_athlete,
          case when p_is_athlete then p_group_id else null end)
  returning id into v_person;
  return v_person;
end;
$$;

-- Unirse a una familia existente como segundo tutor, con un código
create table public.family_invites (
  code text primary key default upper(substr(md5(gen_random_uuid()::text), 1, 8)),
  family_id uuid not null references public.families on delete cascade,
  created_by uuid not null default auth.uid() references auth.users,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '14 days',
  used_by uuid references auth.users,
  used_at timestamptz
);
alter table public.family_invites enable row level security;
create policy invites_own on public.family_invites for select to authenticated
  using (family_id in (select public.my_family_ids()));
create policy invites_create on public.family_invites for insert to authenticated
  with check (family_id in (select public.my_family_ids()) and created_by = auth.uid());

create or replace function public.join_family(p_code text, p_first_name text, p_last_name text, p_phone text)
returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_inv family_invites;
begin
  if v_uid is null then raise exception 'Hace falta iniciar sesión'; end if;
  select * into v_inv from family_invites
   where code = upper(trim(p_code)) and used_at is null and expires_at > now()
   for update;
  if not found then raise exception 'El código no es válido o ha caducado'; end if;

  insert into family_members (family_id, user_id) values (v_inv.family_id, v_uid)
  on conflict do nothing;
  if not exists (select 1 from people where user_id = v_uid) then
    insert into people (family_id, user_id, first_name, last_name, phone, email, is_athlete)
    values (v_inv.family_id, v_uid, trim(p_first_name), trim(p_last_name), p_phone,
            (select email from auth.users where id = v_uid), false);
  end if;
  update family_invites set used_by = v_uid, used_at = now() where code = v_inv.code;
  return v_inv.family_id;
end;
$$;

-- Genera los entrenos de un periodo a partir de los horarios fijos
create or replace function public.generate_sessions(p_from date, p_to date) returns int
language plpgsql security definer set search_path = public as $$
declare
  v_count int;
begin
  if not public.has_perm('entrenos') then
    raise exception 'No tienes permiso para generar entrenos';
  end if;
  insert into sessions (group_id, starts_at, ends_at, discipline, place)
  select s.group_id,
         (d::date + s.starts) at time zone 'Europe/Madrid',
         (d::date + s.ends) at time zone 'Europe/Madrid',
         s.discipline, s.place
  from generate_series(p_from, p_to, interval '1 day') d
  join schedule_slots s on s.weekday = extract(isodow from d)
  on conflict (group_id, starts_at, discipline) do nothing;
  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

-- Nadie puede ejecutar las funciones sin haber iniciado sesión
revoke execute on function public.create_my_family(text, text, date, text, boolean, uuid) from public, anon;
revoke execute on function public.join_family(text, text, text, text) from public, anon;
revoke execute on function public.generate_sessions(date, date) from public, anon;
grant execute on function public.create_my_family(text, text, date, text, boolean, uuid) to authenticated;
grant execute on function public.join_family(text, text, text, text) to authenticated;
grant execute on function public.generate_sessions(date, date) to authenticated;
