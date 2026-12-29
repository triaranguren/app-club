-- Entrenos del 11/01/2027 al 11/06/2027 según el calendario del club,
-- sin festivos ni días sin entrenamiento (Semana Santa y 1 de mayo).
insert into public.sessions (group_id, starts_at, ends_at, discipline, place)
select s.group_id,
       (d::date + s.starts) at time zone 'Europe/Madrid',
       (d::date + s.ends) at time zone 'Europe/Madrid',
       s.discipline, s.place
from generate_series('2027-01-11'::date, '2027-06-11'::date, interval '1 day') d
join public.schedule_slots s on s.weekday = extract(isodow from d)
where d::date not in ('2027-03-19','2027-03-20','2027-03-25','2027-03-26','2027-03-27',
                      '2027-03-29','2027-03-30','2027-03-31','2027-04-01','2027-04-02',
                      '2027-04-03','2027-05-01')
on conflict (group_id, starts_at, discipline) do nothing;
