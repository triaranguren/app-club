-- Grupos y horarios de la temporada 2026/2027 (según la web del club).
-- Los horarios de adultos se añaden desde el panel de la junta.

insert into public.groups (slug, name, section, birth_year_from, birth_year_to, sort) values
  ('renacuajos', 'Renacuajos', 'escuela', 2020, 2022, 1),
  ('pequenos',   'Pequeños',   'escuela', 2015, 2019, 2),
  ('medianos',   'Medianos',   'escuela', 2012, 2014, 3),
  ('mayores',    'Mayores',    'escuela', 2008, 2011, 4),
  ('adultos',    'Adultos',    'adultos', null, null, 5)
on conflict (slug) do nothing;

insert into public.schedule_slots (group_id, weekday, starts, ends, discipline)
select g.id, v.weekday, v.starts::time, v.ends::time, v.discipline
from (values
  ('renacuajos', 2, '18:30', '19:15', 'Carrera'),
  ('renacuajos', 4, '17:15', '17:45', 'Natación'),
  ('renacuajos', 6, '10:30', '12:00', 'Bici'),
  ('pequenos',   1, '17:30', '18:30', 'Carrera'),
  ('pequenos',   2, '17:30', '18:30', 'Natación'),
  ('pequenos',   4, '18:45', '19:30', 'Natación'),
  ('pequenos',   6, '10:30', '12:00', 'Bici'),
  ('medianos',   1, '18:30', '19:30', 'Carrera'),
  ('medianos',   2, '16:30', '17:30', 'Natación'),
  ('medianos',   4, '16:30', '17:15', 'Natación'),
  ('medianos',   5, '16:30', '17:30', 'Natación'),
  ('medianos',   6, '10:30', '12:00', 'Bici'),
  ('mayores',    1, '16:30', '17:30', 'Natación'),
  ('mayores',    2, '19:30', '21:00', 'Carrera'),
  ('mayores',    3, '16:00', '18:00', 'Bici y carrera'),
  ('mayores',    4, '16:30', '18:45', 'Natación y fuerza'),
  ('mayores',    5, '16:30', '17:30', 'Natación')
) as v(slug, weekday, starts, ends, discipline)
join public.groups g on g.slug = v.slug;
