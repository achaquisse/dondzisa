-- Fields the browser used to write itself, which front-desk roles may not:
-- a user's "last seen" (users are manager-only) and a centre's student count
-- (centres are manager-only). The database now keeps both up to date.

-- Last seen: every recorded sign-in (session_self) marks the user.
create function private.touch_last_seen() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.users
  set last_seen_label = 'Agora'
  where id = new.user_id and last_seen_label is distinct from 'Agora';
  return null;
end;
$$;

create trigger touch_last_seen after insert on public.sign_ins
  for each row execute function private.touch_last_seen();

-- Student count: follows inserts and deletes of students.
create function private.count_students() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  centre text := coalesce(new.centre_id, old.centre_id);
  delta integer := case when tg_op = 'INSERT' then 1 else -1 end;
  previous text := current_setting('app.session_bootstrap', true);
begin
  -- Seeds and admin scripts (no signed-in user) set counts explicitly.
  if auth.uid() is null then
    return null;
  end if;
  -- Bookkeeping, not a user action: keep it out of the audit trail.
  perform set_config('app.session_bootstrap', 'on', true);
  update public.centres
  set student_count = greatest(0, coalesce(student_count, 0) + delta)
  where id = centre;
  perform set_config('app.session_bootstrap', coalesce(previous, ''), true);
  return null;
end;
$$;

create trigger count_students after insert or delete on public.students
  for each row execute function private.count_students();
