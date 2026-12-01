-- Access control, auditing and session bootstrap.
--
-- Users are matched to Supabase Auth accounts by confirmed email address. The
-- role a user holds in each learning centre lives in users.centre_roles
-- ({"<centre id>": "<role id>"}); the policies below mirror ROLE_SCOPES in
-- src/data/resources.ts.

grant usage on schema private to authenticated;

-- The confirmed email of the signed-in account, lower case.
create function private.current_email() returns text
language sql stable security definer set search_path = '' as $$
  select lower(u.email)
  from auth.users u
  where u.id = auth.uid() and u.email_confirmed_at is not null;
$$;

create function private.current_user_record() returns public.users
language sql stable security definer set search_path = '' as $$
  select u.*
  from public.users u
  where lower(u.email) = private.current_email() and u.status = 'active';
$$;

-- (centre, role) pairs of the signed-in user in active centres.
create function private.my_roles() returns table (centre_id text, role text)
language sql stable security definer set search_path = '' as $$
  select r.key, r.value
  from public.users u
  cross join lateral jsonb_each_text(u.centre_roles::jsonb) r
  join public.centres c on c.id = r.key and c.status is distinct from 'archived'
  where lower(u.email) = private.current_email() and u.status = 'active';
$$;

-- Centres where the signed-in user holds one of the given roles.
create function private.my_centres(p_roles text[]) returns setof text
language sql stable security definer set search_path = '' as $$
  select distinct centre_id
  from private.my_roles()
  where role = any (p_roles);
$$;

grant execute on all functions in schema private to authenticated;
revoke execute on function private.next_id(text), private.sync_id_sequences() from authenticated;

-- ---------------------------------------------------------------------------
-- Row level security
-- ---------------------------------------------------------------------------

revoke all on all tables in schema public from anon;
grant select, insert, update, delete on all tables in schema public to authenticated;

alter table public.centres enable row level security;
alter table public.roles enable row level security;
alter table public.users enable row level security;
alter table public.sign_ins enable row level security;
alter table public.attendance_history enable row level security;

create policy centres_read on public.centres for select to authenticated
  using (exists (select 1 from private.my_centres('{gestor,secretaria,professor,financeiro}')));
create policy centres_insert on public.centres for insert to authenticated
  with check (exists (select 1 from private.my_centres('{gestor}')));
create policy centres_update on public.centres for update to authenticated
  using (id in (select private.my_centres('{gestor}')))
  with check (id in (select private.my_centres('{gestor}')));
create policy centres_delete on public.centres for delete to authenticated
  using (id in (select private.my_centres('{gestor}')));

create policy roles_read on public.roles for select to authenticated
  using (exists (select 1 from private.my_centres('{gestor,secretaria,professor,financeiro}')));

create policy users_read on public.users for select to authenticated
  using (exists (select 1 from private.my_centres('{gestor,secretaria,professor,financeiro}')));
create policy users_write on public.users for all to authenticated
  using (exists (select 1 from private.my_centres('{gestor}')))
  with check (exists (select 1 from private.my_centres('{gestor}')));

create policy sign_ins_read on public.sign_ins for select to authenticated
  using (exists (select 1 from private.my_centres('{gestor}')));

create policy attendance_history_read on public.attendance_history for select to authenticated
  using (centre_id in (select private.my_centres('{gestor,secretaria,professor,financeiro}')));

do $$
declare
  entry record;
  readers constant text := '{gestor,secretaria,professor,financeiro}';
begin
  for entry in select * from (values
    ('courses', '{gestor}'),
    ('rooms', '{gestor}'),
    ('classes', '{gestor,secretaria}'),
    ('class_cancellations', '{gestor}'),
    ('students', '{gestor,secretaria}'),
    ('student_enrollments', '{gestor,secretaria}'),
    ('student_documents', '{gestor,secretaria}'),
    ('user_invitations', '{gestor}'),
    ('attendance_marks', '{gestor,professor}'),
    ('grade_entries', '{gestor,professor}'),
    ('exam_grades', '{gestor,professor}'),
    ('continuous_assessments', '{gestor,professor}'),
    ('paid_charges', '{gestor,secretaria,financeiro}'),
    ('charge_receipts', '{gestor,secretaria,financeiro}'),
    ('waived_charges', '{gestor,secretaria,financeiro}'),
    ('payment_reversals', '{gestor,secretaria,financeiro}'),
    ('receipt_counters', '{gestor,secretaria,financeiro}'),
    ('expenses', '{gestor,secretaria,financeiro}'),
    ('recurring_expenses', '{gestor,secretaria,financeiro}'),
    ('audit_events', null)
  ) as t(tbl, writers) loop
    execute format('alter table public.%I enable row level security', entry.tbl);
    execute format(
      'create policy %I on public.%I for select to authenticated using (centre_id in (select private.my_centres(%L)))',
      entry.tbl || '_read', entry.tbl,
      case when entry.tbl = 'audit_events' then '{gestor,financeiro}' else readers end
    );
    if entry.writers is not null then
      execute format(
        'create policy %I on public.%I for insert to authenticated with check (centre_id in (select private.my_centres(%L)))',
        entry.tbl || '_insert', entry.tbl, entry.writers
      );
      execute format(
        'create policy %I on public.%I for update to authenticated using (centre_id in (select private.my_centres(%L))) with check (centre_id in (select private.my_centres(%L)))',
        entry.tbl || '_update', entry.tbl, entry.writers, entry.writers
      );
      execute format(
        'create policy %I on public.%I for delete to authenticated using (centre_id in (select private.my_centres(%L)))',
        entry.tbl || '_delete', entry.tbl, entry.writers
      );
    end if;
  end loop;
end;
$$;

-- A manager may only grant, change or revoke roles in centres they manage, and
-- may only change the identity of users whose centres they all manage.
create function private.guard_user_change() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  managed text[];
  before_roles jsonb := case when tg_op = 'INSERT' then '{}' else old.centre_roles::jsonb end;
  after_roles jsonb := case when tg_op = 'DELETE' then '{}' else new.centre_roles::jsonb end;
  centre text;
begin
  if auth.uid() is null or current_setting('app.session_bootstrap', true) = 'on' then
    return coalesce(new, old);
  end if;
  managed := array(select private.my_centres('{gestor}'));
  for centre in
    select key from jsonb_each(before_roles)
    union
    select key from jsonb_each(after_roles)
  loop
    if (before_roles -> centre) is distinct from (after_roles -> centre)
      and not centre = any (managed) then
      raise exception 'Role changes in centre % require the gestor role there.', centre
        using errcode = '42501';
    end if;
  end loop;
  if tg_op = 'DELETE'
    or (tg_op = 'UPDATE' and (lower(old.email) <> lower(new.email) or old.status is distinct from new.status)) then
    for centre in select key from jsonb_each(before_roles) loop
      if not centre = any (managed) then
        raise exception 'Changing this user requires the gestor role in centre %.', centre
          using errcode = '42501';
      end if;
    end loop;
  end if;
  return coalesce(new, old);
end;
$$;

create trigger guard_user_change before insert or update or delete on public.users
  for each row execute function private.guard_user_change();

-- ---------------------------------------------------------------------------
-- Audit trail
-- ---------------------------------------------------------------------------

create function private.request_header(p_name text) returns text
language sql stable set search_path = '' as $$
  select nullif(current_setting('request.headers', true), '')::json ->> p_name;
$$;

create function private.device_label() returns text
language plpgsql stable set search_path = '' as $$
declare
  agent text := coalesce(private.request_header('user-agent'), '');
  browser text;
  system text;
begin
  browser := case
    when agent ~ 'Edg/' then 'Edge'
    when agent ~ 'Chrome/' then 'Chrome'
    when agent ~ 'Firefox/' then 'Firefox'
    when agent ~ 'Safari/' then 'Safari'
    else '' end;
  system := case
    when agent ~ 'Android' then 'Android'
    when agent ~ 'iPhone|iPad' then 'iPhone'
    when agent ~ 'Windows' then 'Windows'
    when agent ~ 'Mac OS X' then 'macOS'
    when agent ~ 'Linux' then 'Linux'
    else '' end;
  return coalesce(nullif(concat_ws(' · ', nullif(browser, ''), nullif(system, '')), ''), 'Cliente da API');
end;
$$;

create function private.audit_change() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  collection text := tg_argv[0];
  module text := tg_argv[1];
  actor public.users;
  method text := case tg_op when 'INSERT' then 'POST' when 'UPDATE' then 'PUT' else 'DELETE' end;
  action text;
  row_before jsonb := case when tg_op = 'INSERT' then null else to_jsonb(old) end;
  row_after jsonb := case when tg_op = 'DELETE' then null else to_jsonb(new) end;
  item_id text := coalesce(row_after ->> 'id', row_before ->> 'id');
  mine text[];
  centres text[];
  centre text;
  hidden constant text[] := '{seq,centre_id,idempotency_key,created_at}';
begin
  if auth.uid() is null or current_setting('app.session_bootstrap', true) = 'on' then
    return null;
  end if;
  actor := private.current_user_record();
  if actor.id is null then
    return null;
  end if;
  mine := array(select private.my_centres('{gestor,secretaria,professor,financeiro}'));
  if collection = 'centres' then
    centres := array[item_id];
  elsif collection = 'users' then
    select array_agg(distinct key) into centres from (
      select jsonb_object_keys(coalesce(row_before -> 'centre_roles', '{}')) as key
      union
      select jsonb_object_keys(coalesce(row_after -> 'centre_roles', '{}'))
    ) keys;
  else
    centres := array[coalesce(row_after ->> 'centre_id', row_before ->> 'centre_id')];
  end if;
  action := case
    when collection in ('centres', 'users') then 'perm'
    when collection = 'user-invitations' and method <> 'DELETE' then 'perm'
    when collection = 'paid-charges' and method <> 'DELETE' then 'pay'
    when collection in ('waived-charges', 'payment-reversals') and method <> 'DELETE' then 'cancel'
    when method = 'POST' then 'create'
    when method = 'PUT' then 'update'
    else 'delete' end;
  foreach centre in array coalesce(centres, '{}') loop
    continue when centre is null or not centre = any (mine);
    insert into public.audit_events (
      centre_id, occurred_at, user_name, action, module_label, description,
      value_before, value_after, ip_address, device_label
    ) values (
      centre,
      date_trunc('minute', now() at time zone 'Africa/Maputo'),
      coalesce(nullif(actor.name, ''), actor.email),
      action,
      module,
      left(method || ' ' || collection || '/' || item_id, 500),
      coalesce(left((row_before - hidden)::text, 500), ''),
      coalesce(left((row_after - hidden)::text, 500), ''),
      left(coalesce(trim(split_part(private.request_header('x-forwarded-for'), ',', 1)), ''), 45),
      private.device_label()
    );
  end loop;
  return null;
end;
$$;

do $$
declare
  entry record;
begin
  for entry in select * from (values
    ('centres', 'centres', 'Centros e acessos'),
    ('users', 'users', 'Centros e acessos'),
    ('user_invitations', 'user-invitations', 'Centros e acessos'),
    ('courses', 'courses', 'Cursos e turmas'),
    ('rooms', 'rooms', 'rooms'),
    ('classes', 'classes', 'Cursos e turmas'),
    ('class_cancellations', 'class-cancellations', 'Cursos e turmas'),
    ('students', 'students', 'Estudantes'),
    ('student_enrollments', 'student-enrollments', 'Estudantes'),
    ('student_documents', 'student-documents', 'Estudantes'),
    ('attendance_marks', 'attendance-marks', 'Presenças'),
    ('grade_entries', 'grade-entries', 'Avaliações'),
    ('exam_grades', 'exam-grades', 'Avaliações'),
    ('continuous_assessments', 'continuous-assessments', 'Avaliações'),
    ('paid_charges', 'paid-charges', 'Propinas'),
    ('charge_receipts', 'charge-receipts', 'Propinas'),
    ('waived_charges', 'waived-charges', 'Propinas'),
    ('payment_reversals', 'payment-reversals', 'Propinas'),
    ('receipt_counters', 'receipt-counters', 'Propinas'),
    ('expenses', 'expenses', 'Despesas'),
    ('recurring_expenses', 'recurring-expenses', 'Despesas')
  ) as t(tbl, collection, module) loop
    execute format(
      'create trigger audit_change after insert or update or delete on public.%I for each row execute function private.audit_change(%L, %L)',
      entry.tbl, entry.collection, entry.module
    );
  end loop;
end;
$$;

-- ---------------------------------------------------------------------------
-- Attendance history: attendance mark ids are class id followed by student id.
-- ---------------------------------------------------------------------------

create function private.record_attendance() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  match_class text;
  match_student text;
  matches integer;
begin
  if new.status is null then
    return null;
  end if;
  select count(*), min(c.id), min(s.id) into matches, match_class, match_student
  from public.classes c
  join public.students s on s.centre_id = c.centre_id
  where c.centre_id = new.centre_id and c.id || s.id = new.id;
  if matches = 1 then
    insert into public.attendance_history (centre_id, student_id, class_id, date, status)
    values (new.centre_id, match_student, match_class, (now() at time zone 'Africa/Maputo')::date, new.status)
    on conflict (centre_id, student_id, class_id, date) do update set status = excluded.status;
  end if;
  return null;
end;
$$;

create trigger record_attendance after insert or update of status on public.attendance_marks
  for each row execute function private.record_attendance();

-- ---------------------------------------------------------------------------
-- Session bootstrap: GET /users/self
-- ---------------------------------------------------------------------------

-- Accepts pending invitations for the signed-in email, refreshes the profile
-- picture, records the sign-in and returns the user with their centres.
-- Returns {"status": "not_associated", "email": ...} when the account has no
-- role in an active centre.
create function public.session_self() returns json
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_email text := private.current_email();
  meta jsonb;
  claims jsonb := auth.jwt();
  invited record;
  member public.users;
  roles jsonb;
  v_picture text;
  fingerprint text;
  centres json;
begin
  if v_email is null then
    raise exception 'A signed-in account with a confirmed email is required.'
      using errcode = '28000';
  end if;
  perform set_config('app.session_bootstrap', 'on', true);
  select raw_user_meta_data into meta from auth.users where id = auth.uid();
  select * into member from public.users u where lower(u.email) = v_email;

  if member.id is null or member.status = 'active' then
    for invited in
      select i.* from public.user_invitations i
      join public.centres c on c.id = i.centre_id and c.status is distinct from 'archived'
      where lower(i.email) = v_email
        and i.role_id in ('gestor', 'secretaria', 'professor', 'financeiro')
      order by i.seq
    loop
      if member.id is null then
        insert into public.users (email, name, status, centre_roles, sign_in_method)
        values (
          v_email,
          coalesce(nullif(meta ->> 'full_name', ''), nullif(meta ->> 'name', ''), nullif(invited.name, ''), v_email),
          'active', '{}',
          case when claims -> 'app_metadata' ->> 'provider' = 'google' then 'google' else 'pass' end
        )
        returning * into member;
      end if;
      roles := member.centre_roles::jsonb;
      if not roles ? invited.centre_id then
        roles := roles || jsonb_build_object(invited.centre_id, invited.role_id);
        update public.users set centre_roles = roles::json where id = member.id
        returning * into member;
      end if;
      delete from public.user_invitations where centre_id = invited.centre_id and id = invited.id;
    end loop;
  end if;

  if member.id is null or member.status <> 'active' then
    return json_build_object('status', 'not_associated', 'email', v_email);
  end if;

  v_picture := coalesce(meta ->> 'avatar_url', meta ->> 'picture');
  if v_picture like 'https://%' and length(v_picture) <= 2048 and v_picture is distinct from member.picture then
    update public.users set picture = v_picture where id = member.id;
  end if;

  select json_agg(json_build_object('id', c.id, 'name', c.name, 'city', coalesce(c.city, ''), 'role', r.value) order by c.seq)
  into centres
  from jsonb_each_text(member.centre_roles::jsonb) r
  join public.centres c on c.id = r.key and c.status is distinct from 'archived';

  if centres is null then
    return json_build_object('status', 'not_associated', 'email', v_email);
  end if;

  fingerprint := encode(extensions.digest(coalesce(claims ->> 'session_id', claims ->> 'sub'), 'sha256'), 'hex');
  insert into public.sign_ins (user_id, user_name, email, signed_in_at, token_fingerprint, token_issued_at, token_expires_at)
  values (
    member.id, member.name, member.email, date_trunc('second', now()), fingerprint,
    to_timestamp((claims ->> 'iat')::double precision),
    to_timestamp((claims ->> 'exp')::double precision)
  )
  on conflict (token_fingerprint) do nothing;

  return json_build_object(
    'status', 'ok',
    'id', member.id,
    'name', member.name,
    'email', member.email,
    'centres', centres
  );
end;
$$;

revoke execute on function public.session_self() from public, anon;
grant execute on function public.session_self() to authenticated;

-- ---------------------------------------------------------------------------
-- Student photos and document images
-- Object names: <centre id>/<student id>/photo
--               <centre id>/<student id>/documents/<document id>
-- ---------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('student-media', 'student-media', false, 5242880, '{image/jpeg,image/png,image/gif}')
on conflict (id) do nothing;

create policy student_media_read on storage.objects for select to authenticated
  using (
    bucket_id = 'student-media'
    and (storage.foldername(name))[1] in (select private.my_centres('{gestor,secretaria,professor,financeiro}'))
  );
create policy student_media_insert on storage.objects for insert to authenticated
  with check (
    bucket_id = 'student-media'
    and (storage.foldername(name))[1] in (select private.my_centres('{gestor,secretaria}'))
  );
create policy student_media_update on storage.objects for update to authenticated
  using (
    bucket_id = 'student-media'
    and (storage.foldername(name))[1] in (select private.my_centres('{gestor,secretaria}'))
  );
create policy student_media_delete on storage.objects for delete to authenticated
  using (
    bucket_id = 'student-media'
    and (storage.foldername(name))[1] in (select private.my_centres('{gestor,secretaria}'))
  );
