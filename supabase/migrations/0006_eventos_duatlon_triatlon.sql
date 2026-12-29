-- Pruebas organizadas por el club en la temporada 2026/2027 (hora provisional 10:00)
insert into public.events (kind, title, description, starts_at, place, level, registration_open, allow_volunteers, created_by)
select 'evento', v.title,
       'Prueba organizada por el club. Buscamos participantes y voluntarios. Horario e inscripciones por confirmar.',
       (v.d || ' 10:00')::timestamp at time zone 'Europe/Madrid', v.place, 'club', false, true, u.id
from (values ('Duatlón Valle de Aranguren', '2027-03-14', 'Valle de Aranguren'),
             ('Triatlón de Beriáin', '2027-06-13', 'Beriáin')) as v(title, d, place)
cross join (select user_id as id from public.user_roles where role = 'presidente' limit 1) u
where not exists (select 1 from public.events e where e.title = v.title);
