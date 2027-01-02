-- The day each student was enrolled in a class. Until January 2027 the app
-- wrote the same one, 2026-10-01, on every enrolment, and the same date on
-- every dropout, cancellation and transfer. Tuition is charged from the
-- enrolment on, and until the dropout or transfer.

-- A student's first class is saved together with this record. When other
-- classes, or a transfer, came later, the record does not say when: those
-- dates stay as they are.
update public.student_enrollments
set enrollments = jsonb_set(
  enrollments::jsonb, '{0,enrolled_on}',
  to_jsonb((created_at at time zone 'Africa/Maputo')::date::text)
)::json
where json_typeof(enrollments) = 'array'
  and json_array_length(enrollments) = 1
  and enrollments #>> '{0,enrolled_on}' = '2026-10-01'
  and coalesce(enrollments #>> '{0,transferred_from_class_id}', '') = '';

-- Browsers still running the previous version of the app keep writing the
-- fixed date until they are reloaded: what was already stored for the class
-- stays, and what is new happened today.
create function private.fix_enrolment_dates() returns trigger
language plpgsql set search_path = '' as $$
declare
  today constant date := (now() at time zone 'Africa/Maputo')::date;
  entries jsonb := new.enrollments::jsonb;
  stored jsonb := '[]';
  known jsonb;
  field record;
begin
  if jsonb_typeof(entries) is distinct from 'array'
    or new.enrollments::text !~ '2026-10-01|01 Out 2026' then
    return new;
  end if;
  if tg_op = 'UPDATE' and json_typeof(old.enrollments) = 'array' then
    stored := old.enrollments::jsonb;
  end if;
  for position in 0 .. jsonb_array_length(entries) - 1 loop
    select entry into known from jsonb_array_elements(stored) as entry
    where entry ->> 'class_id' = entries -> position ->> 'class_id'
    limit 1;
    for field in select * from (values
      ('enrolled_on', '2026-10-01', today::text),
      ('status_date_label', '01 Out 2026', private.date_label(now())),
      ('transfer_date_label', '01 Out 2026', private.date_label(now()))
    ) as f(name, fixed, actual) loop
      if entries -> position ->> field.name = field.fixed then
        entries := jsonb_set(
          entries, array[position::text, field.name],
          to_jsonb(coalesce(nullif(known ->> field.name, ''), field.actual))
        );
      end if;
    end loop;
  end loop;
  new.enrollments := entries::json;
  return new;
end;
$$;

create trigger fix_enrolment_dates before insert or update on public.student_enrollments
  for each row execute function private.fix_enrolment_dates();
