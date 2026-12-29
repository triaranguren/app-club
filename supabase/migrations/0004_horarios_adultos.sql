-- Horarios de adultos, temporada 2026/2027
insert into public.schedule_slots (group_id, weekday, starts, ends, discipline)
select g.id, v.weekday, v.starts::time, v.ends::time, v.discipline
from (values
  (2, '19:30', '21:00', 'Carrera a pie'),
  (4, '18:30', '19:30', 'Carrera a pie'),
  (1, '17:30', '18:30', 'Natación'),
  (4, '19:30', '20:30', 'Natación'),
  (5, '17:30', '18:30', 'Natación'),
  (3, '20:15', '21:15', 'Fuerza (plazas limitadas)'),
  (3, '16:00', '18:00', 'Ciclismo + transición')
) as v(weekday, starts, ends, discipline)
cross join public.groups g
where g.slug = 'adultos'
  and not exists (select 1 from public.schedule_slots s where s.group_id = g.id);
