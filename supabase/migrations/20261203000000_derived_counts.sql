-- Counts shown in the app are derived from the data instead of stored as
-- typed numbers. Seeds wrote demo figures (e.g. 142 students in a centre that
-- holds 16) and the previous trigger only added or subtracted one from them,
-- so they never matched the lists.
--
--   centres.student_count   students of the centre (as the students list)
--   centres.class_count     classes of the centre that are not archived
--   centres.user_count      users with a role in the centre
--   classes.enrolled_count  students with an active enrolment in the class;
--                           archived classes keep their last (historic) value
--
-- BEFORE triggers compute the values, so whatever a client sends for them is
-- ignored; changes to students, enrolments, classes and users "touch" the
-- centre (and its classes) so the values are computed again.

drop trigger if exists count_students on public.students;
drop function if exists private.count_students();

-- Students actively enrolled in a class. The enrolment records, when the
-- student has them, are authoritative (they follow transfers, drop-outs and
-- annulments); otherwise the student's class list is, where a dropped-out
-- student has left the first class (as the app shows it).
create function private.class_enrolled_count(p_centre text, p_class text)
returns integer
language sql stable security definer set search_path = '' as $$
  select count(*)::integer
  from public.students s
  where s.centre_id = p_centre
    and case
      when exists (
        select 1 from public.student_enrollments e
        where e.centre_id = s.centre_id and e.id = s.id
      ) then exists (
        select 1
        from public.student_enrollments e
        cross join lateral json_array_elements(
          case when json_typeof(e.enrollments) = 'array' then e.enrollments else '[]'::json end
        ) x
        where e.centre_id = s.centre_id
          and e.id = s.id
          and x ->> 'class_id' = p_class
          and coalesce(x ->> 'status', 'active') = 'active'
      )
      else p_class = any (coalesce(s.class_ids, '{}'))
        and not (s.status = 'drop' and s.class_ids[1] = p_class)
    end;
$$;

create function private.derive_centre_counts() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  new.student_count := (
    select count(*) from public.students s where s.centre_id = new.id
  );
  new.class_count := (
    select count(*) from public.classes k where k.centre_id = new.id and not k.archived
  );
  new.user_count := (
    select count(*) from public.users u where u.centre_roles::jsonb ? new.id
  );
  return new;
end;
$$;

create trigger derive_counts before insert or update on public.centres
  for each row execute function private.derive_centre_counts();

create function private.derive_class_count() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if not new.archived then
    new.enrolled_count := private.class_enrolled_count(new.centre_id, new.id);
  elsif tg_op = 'UPDATE' and old.archived is distinct from new.archived then
    -- Archiving keeps the count of the class as it ended.
    new.enrolled_count := old.enrolled_count;
  end if;
  return new;
end;
$$;

create trigger derive_counts before insert or update on public.classes
  for each row execute function private.derive_class_count();

-- Recomputes the counts of `p_centre` and of its open classes. Bookkeeping,
-- not a user action: it stays out of the audit trail.
create function private.refresh_counts(p_centre text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  previous text := current_setting('app.session_bootstrap', true);
begin
  if p_centre is null then
    return;
  end if;
  perform set_config('app.session_bootstrap', 'on', true);
  update public.classes set enrolled_count = enrolled_count
  where centre_id = p_centre and not archived;
  update public.centres set student_count = student_count where id = p_centre;
  perform set_config('app.session_bootstrap', coalesce(previous, ''), true);
end;
$$;

-- Students, enrolments and classes: the centre of the row (before and after).
create function private.refresh_counts_of_row() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op <> 'INSERT' then
    perform private.refresh_counts(old.centre_id);
  end if;
  if tg_op <> 'DELETE' and (tg_op = 'INSERT' or new.centre_id is distinct from old.centre_id) then
    perform private.refresh_counts(new.centre_id);
  end if;
  return null;
end;
$$;

create trigger refresh_counts after insert or update or delete on public.students
  for each row execute function private.refresh_counts_of_row();
create trigger refresh_counts after insert or update or delete on public.student_enrollments
  for each row execute function private.refresh_counts_of_row();
-- Only changes that alter the counts: refresh_counts itself updates
-- enrolled_count, which must not fire this again.
create trigger refresh_counts after insert or delete or update of archived, centre_id on public.classes
  for each row execute function private.refresh_counts_of_row();

-- Users: every centre they gain or lose a role in.
create function private.refresh_counts_of_user() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  centre text;
begin
  for centre in
    select jsonb_object_keys(coalesce(case when tg_op <> 'INSERT' then old.centre_roles::jsonb end, '{}'))
    union
    select jsonb_object_keys(coalesce(case when tg_op <> 'DELETE' then new.centre_roles::jsonb end, '{}'))
  loop
    perform private.refresh_counts(centre);
  end loop;
  return null;
end;
$$;

create trigger refresh_counts after insert or update of centre_roles or delete on public.users
  for each row execute function private.refresh_counts_of_user();

-- Correct the counts already stored.
do $$
declare
  centre record;
begin
  for centre in select id from public.centres loop
    perform private.refresh_counts(centre.id);
  end loop;
end;
$$;
