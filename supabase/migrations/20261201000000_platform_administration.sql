-- Platform administration and the three centre roles.
--
-- * A whitelist of platform administrators (private.platform_admins) reaches
--   the /administrator area: they create, edit and archive centres, choose
--   each centre's Gestor principal and read the audit trail and sign-ins of
--   every centre. Add an administrator with:
--     insert into private.platform_admins (email) values ('someone@example.com');
-- * Centre roles are now gestor (Gestor principal), secretaria and professor.
--   Former "financeiro" members become "secretaria".
-- * Each centre has at most one Gestor principal. Only platform administrators
--   grant or take away that role; the Gestor principal invites and manages the
--   other members of their centre.

-- ---------------------------------------------------------------------------
-- Platform administrators
-- ---------------------------------------------------------------------------

create table private.platform_admins (
  email text primary key check (email = lower(email) and length(email) between 3 and 120),
  created_at timestamptz not null default now()
);

create function private.is_platform_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from private.platform_admins a
    where a.email = private.current_email()
  );
$$;

grant execute on function private.is_platform_admin() to authenticated;

-- ---------------------------------------------------------------------------
-- Remove the "financeiro" role
-- ---------------------------------------------------------------------------

alter table public.users disable trigger guard_user_change;
alter table public.users disable trigger audit_change;

update public.users u
set centre_roles = (
  select coalesce(jsonb_object_agg(r.key, case when r.value = 'financeiro' then 'secretaria' else r.value end), '{}'::jsonb)
  from jsonb_each_text(u.centre_roles::jsonb) r
)::json
where u.centre_roles::jsonb::text like '%"financeiro"%';

-- Keep the earliest Gestor principal of each centre; later ones become
-- secretaria so the one-manager rule below holds for existing data.
with ranked as (
  select u.id, r.key as centre_id,
         row_number() over (partition by r.key order by u.seq) as position
  from public.users u
  cross join lateral jsonb_each_text(u.centre_roles::jsonb) r
  where r.value = 'gestor'
)
update public.users u
set centre_roles = (u.centre_roles::jsonb || jsonb_build_object(ranked.centre_id, 'secretaria'))::json
from ranked
where ranked.id = u.id and ranked.position > 1;

alter table public.users enable trigger guard_user_change;
alter table public.users enable trigger audit_change;

alter table public.user_invitations disable trigger audit_change;
update public.user_invitations set role_id = 'secretaria' where role_id = 'financeiro';
alter table public.user_invitations enable trigger audit_change;

delete from public.roles where id = 'financeiro';

alter table public.roles drop constraint roles_id_check;
alter table public.roles add constraint roles_id_check
  check (id in ('gestor', 'secretaria', 'professor'));
alter table public.user_invitations drop constraint user_invitations_role_id_check;
alter table public.user_invitations add constraint user_invitations_role_id_check
  check (role_id in ('gestor', 'secretaria', 'professor'));

-- Policies listed the role in their role arrays: drop it from every one.
do $$
declare
  policy record;
  strip constant text := '(,financeiro\M|\mfinanceiro,)';
begin
  for policy in
    select schemaname, tablename, policyname, qual, with_check
    from pg_policies
    where schemaname in ('public', 'storage')
      and (coalesce(qual, '') ~ 'financeiro' or coalesce(with_check, '') ~ 'financeiro')
  loop
    if policy.qual is not null and policy.with_check is not null then
      execute format('alter policy %I on %I.%I using (%s) with check (%s)',
        policy.policyname, policy.schemaname, policy.tablename,
        regexp_replace(policy.qual, strip, '', 'g'),
        regexp_replace(policy.with_check, strip, '', 'g'));
    elsif policy.qual is not null then
      execute format('alter policy %I on %I.%I using (%s)',
        policy.policyname, policy.schemaname, policy.tablename,
        regexp_replace(policy.qual, strip, '', 'g'));
    else
      execute format('alter policy %I on %I.%I with check (%s)',
        policy.policyname, policy.schemaname, policy.tablename,
        regexp_replace(policy.with_check, strip, '', 'g'));
    end if;
  end loop;
end;
$$;

-- ---------------------------------------------------------------------------
-- Row level security for the administration area
-- ---------------------------------------------------------------------------

drop policy centres_read on public.centres;
drop policy centres_insert on public.centres;
drop policy centres_update on public.centres;
drop policy centres_delete on public.centres;

create policy centres_read on public.centres for select to authenticated
  using (
    private.is_platform_admin()
    or exists (select 1 from private.my_centres('{gestor,secretaria,professor}'))
  );
create policy centres_insert on public.centres for insert to authenticated
  with check (private.is_platform_admin());
create policy centres_update on public.centres for update to authenticated
  using (private.is_platform_admin())
  with check (private.is_platform_admin());
create policy centres_delete on public.centres for delete to authenticated
  using (private.is_platform_admin());

drop policy roles_read on public.roles;
create policy roles_read on public.roles for select to authenticated
  using (
    private.is_platform_admin()
    or exists (select 1 from private.my_centres('{gestor,secretaria,professor}'))
  );

drop policy users_read on public.users;
drop policy users_write on public.users;
create policy users_read on public.users for select to authenticated
  using (
    private.is_platform_admin()
    or exists (select 1 from private.my_centres('{gestor,secretaria,professor}'))
  );
create policy users_write on public.users for all to authenticated
  using (private.is_platform_admin() or exists (select 1 from private.my_centres('{gestor}')))
  with check (private.is_platform_admin() or exists (select 1 from private.my_centres('{gestor}')));

drop policy sign_ins_read on public.sign_ins;
create policy sign_ins_read on public.sign_ins for select to authenticated
  using (private.is_platform_admin());

drop policy audit_events_read on public.audit_events;
create policy audit_events_read on public.audit_events for select to authenticated
  using (private.is_platform_admin());

drop policy user_invitations_read on public.user_invitations;
create policy user_invitations_read on public.user_invitations for select to authenticated
  using (
    private.is_platform_admin()
    or centre_id in (select private.my_centres('{gestor,secretaria,professor}'))
  );

-- ---------------------------------------------------------------------------
-- One Gestor principal per centre, granted only by platform administrators
-- ---------------------------------------------------------------------------

create function private.lock_centre_manager(p_centre text) returns void
language sql volatile set search_path = '' as $$
  select pg_advisory_xact_lock(hashtextextended('centre-manager:' || p_centre, 0));
$$;

-- A centre may not get a second Gestor principal, whoever makes the change.
create function private.guard_single_manager() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  before_roles jsonb := case when tg_op = 'INSERT' then '{}' else old.centre_roles::jsonb end;
  centre text;
begin
  for centre in
    select key from jsonb_each_text(new.centre_roles::jsonb)
    where value = 'gestor' and (before_roles ->> key) is distinct from 'gestor'
  loop
    perform private.lock_centre_manager(centre);
    if exists (
      select 1 from public.users u
      where u.id <> new.id and u.centre_roles::jsonb ->> centre = 'gestor'
    ) then
      raise exception 'O centro % já tem um Gestor principal.', centre
        using errcode = '23505';
    end if;
  end loop;
  return new;
end;
$$;

-- Named to run after guard_user_change, so permission errors come first.
create trigger guard_user_single_manager before insert or update of centre_roles on public.users
  for each row execute function private.guard_single_manager();

-- Gestores manage the secretaria and professor roles of their own centres.
-- Granting or removing the Gestor principal role, and changing users outside
-- the centres one manages, needs a platform administrator.
create or replace function private.guard_user_change() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  managed text[];
  before_roles jsonb := case when tg_op = 'INSERT' then '{}' else old.centre_roles::jsonb end;
  after_roles jsonb := case when tg_op = 'DELETE' then '{}' else new.centre_roles::jsonb end;
  centre text;
begin
  if auth.uid() is null
    or current_setting('app.session_bootstrap', true) = 'on'
    or private.is_platform_admin() then
    return coalesce(new, old);
  end if;
  managed := array(select private.my_centres('{gestor}'));
  for centre in
    select key from jsonb_each(before_roles)
    union
    select key from jsonb_each(after_roles)
  loop
    if (before_roles -> centre) is distinct from (after_roles -> centre) then
      if not centre = any (managed) then
        raise exception 'Role changes in centre % require the gestor role there.', centre
          using errcode = '42501';
      end if;
      if before_roles ->> centre = 'gestor' or after_roles ->> centre = 'gestor' then
        raise exception 'Only platform administrators choose the Gestor principal of centre %.', centre
          using errcode = '42501';
      end if;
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

-- Invitations to the Gestor principal role come from platform administrators,
-- and only while the centre has no manager and no other pending one.
create function private.guard_invitation() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.role_id is distinct from 'gestor' then
    return new;
  end if;
  if auth.uid() is not null
    and current_setting('app.session_bootstrap', true) is distinct from 'on'
    and not private.is_platform_admin() then
    raise exception 'Only platform administrators invite the Gestor principal of centre %.', new.centre_id
      using errcode = '42501';
  end if;
  perform private.lock_centre_manager(new.centre_id);
  if exists (
    select 1 from public.users u where u.centre_roles::jsonb ->> new.centre_id = 'gestor'
  ) or exists (
    select 1 from public.user_invitations i
    where i.centre_id = new.centre_id and i.role_id = 'gestor' and i.id <> coalesce(new.id, '')
  ) then
    raise exception 'O centro % já tem um Gestor principal.', new.centre_id
      using errcode = '23505';
  end if;
  return new;
end;
$$;

create trigger guard_invitation before insert or update of role_id, centre_id on public.user_invitations
  for each row execute function private.guard_invitation();

-- Makes p_email the Gestor principal of p_centre. The previous manager stays
-- in the centre as secretaria. Someone without an account gets an invitation.
-- Returns {"email", "name", "status": "active" | "invited"}.
create function public.admin_set_centre_manager(p_centre text, p_email text, p_name text default null)
returns json
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_email text := lower(trim(coalesce(p_email, '')));
  v_name text := nullif(trim(coalesce(p_name, '')), '');
  current_manager public.users;
  member public.users;
  actor text;
begin
  if not private.is_platform_admin() then
    raise exception 'Only platform administrators choose the Gestor principal.'
      using errcode = '42501';
  end if;
  if v_email !~ '^[^\s@]+@[^\s@]+\.[^\s@]{2,}$' or length(v_email) > 120 then
    raise exception 'Invalid email for the Gestor principal.' using errcode = '22023';
  end if;
  if not exists (select 1 from public.centres c where c.id = p_centre) then
    raise exception 'No centre with id %.', p_centre using errcode = '22023';
  end if;
  perform private.lock_centre_manager(p_centre);

  select * into current_manager from public.users u
  where u.centre_roles::jsonb ->> p_centre = 'gestor';
  if current_manager.id is not null and lower(current_manager.email) = v_email then
    delete from public.user_invitations where centre_id = p_centre and role_id = 'gestor';
    return json_build_object('email', current_manager.email, 'name', current_manager.name, 'status', 'active');
  end if;

  if current_manager.id is not null then
    update public.users
    set centre_roles = (centre_roles::jsonb || jsonb_build_object(p_centre, 'secretaria'))::json
    where id = current_manager.id;
  end if;
  delete from public.user_invitations
  where centre_id = p_centre and (role_id = 'gestor' or lower(email) = v_email);

  select * into member from public.users u where lower(u.email) = v_email;
  if member.id is not null then
    update public.users
    set centre_roles = (centre_roles::jsonb || jsonb_build_object(p_centre, 'gestor'))::json
    where id = member.id
    returning * into member;
    return json_build_object('email', member.email, 'name', member.name, 'status', 'active');
  end if;

  actor := coalesce(
    (select nullif(u.name, '') from public.users u where lower(u.email) = private.current_email()),
    private.current_email()
  );
  insert into public.user_invitations (centre_id, email, name, role_id, sent_label, invited_by_name)
  values (
    p_centre, v_email, v_name, 'gestor',
    to_char(now() at time zone 'Africa/Maputo', 'DD/MM/YYYY'), actor
  );
  return json_build_object('email', v_email, 'name', v_name, 'status', 'invited');
end;
$$;

revoke execute on function public.admin_set_centre_manager(text, text, text) from public, anon;
grant execute on function public.admin_set_centre_manager(text, text, text) to authenticated;

-- ---------------------------------------------------------------------------
-- Audit trail: record what platform administrators change as well
-- ---------------------------------------------------------------------------

create or replace function private.audit_change() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  collection text := tg_argv[0];
  module text := tg_argv[1];
  actor public.users;
  actor_name text;
  admin boolean := private.is_platform_admin();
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
  actor_name := coalesce(nullif(actor.name, ''), actor.email,
    case when admin then private.current_email() end);
  if actor_name is null then
    return null;
  end if;
  mine := array(select private.my_centres('{gestor,secretaria,professor}'));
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
    continue when centre is null or not (admin or centre = any (mine));
    continue when not exists (select 1 from public.centres c where c.id = centre);
    insert into public.audit_events (
      centre_id, occurred_at, user_name, action, module_label, description,
      value_before, value_after, ip_address, device_label
    ) values (
      centre,
      date_trunc('minute', now() at time zone 'Africa/Maputo'),
      actor_name,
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

-- ---------------------------------------------------------------------------
-- Session bootstrap: GET /users/self now says whether the account is a
-- platform administrator; administrators may sign in without any centre.
-- ---------------------------------------------------------------------------

create or replace function public.session_self() returns json
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_email text := private.current_email();
  v_admin boolean := private.is_platform_admin();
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
        and i.role_id in ('gestor', 'secretaria', 'professor')
      order by i.seq
    loop
      -- A Gestor principal invitation lapses once the centre has a manager.
      if invited.role_id = 'gestor' and exists (
        select 1 from public.users u
        where u.centre_roles::jsonb ->> invited.centre_id = 'gestor'
          and u.id is distinct from member.id
      ) then
        delete from public.user_invitations where centre_id = invited.centre_id and id = invited.id;
        continue;
      end if;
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

  if member.id is not null and member.status = 'active' then
    v_picture := coalesce(meta ->> 'avatar_url', meta ->> 'picture');
    if v_picture like 'https://%' and length(v_picture) <= 2048 and v_picture is distinct from member.picture then
      update public.users set picture = v_picture where id = member.id;
    end if;

    select json_agg(json_build_object('id', c.id, 'name', c.name, 'city', coalesce(c.city, ''), 'role', r.value) order by c.seq)
    into centres
    from jsonb_each_text(member.centre_roles::jsonb) r
    join public.centres c on c.id = r.key and c.status is distinct from 'archived';
  end if;

  if centres is null and not v_admin then
    return json_build_object('status', 'not_associated', 'email', v_email);
  end if;

  fingerprint := encode(extensions.digest(coalesce(claims ->> 'session_id', claims ->> 'sub'), 'sha256'), 'hex');
  insert into public.sign_ins (user_id, user_name, email, signed_in_at, token_fingerprint, token_issued_at, token_expires_at)
  values (
    case when member.status = 'active' then member.id end,
    coalesce(
      case when member.status = 'active' then nullif(member.name, '') end,
      nullif(meta ->> 'full_name', ''), nullif(meta ->> 'name', ''), v_email
    ),
    v_email, date_trunc('second', now()), fingerprint,
    to_timestamp((claims ->> 'iat')::double precision),
    to_timestamp((claims ->> 'exp')::double precision)
  )
  on conflict (token_fingerprint) do nothing;

  return json_build_object(
    'status', 'ok',
    'id', case when member.status = 'active' then member.id else '' end,
    'name', coalesce(
      case when member.status = 'active' then nullif(member.name, '') end,
      nullif(meta ->> 'full_name', ''), nullif(meta ->> 'name', ''), v_email
    ),
    'email', coalesce(case when member.status = 'active' then member.email end, v_email),
    'admin', v_admin,
    'centres', coalesce(centres, '[]'::json)
  );
end;
$$;
