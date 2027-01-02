-- A centre may have several Gestores principais.
--
-- * The one-manager rule is gone. Platform administrators now set the complete
--   list of a centre's managers with admin_set_centre_managers().
-- * Granting and taking away the role stays with platform administrators. With
--   more than one manager in a centre, that also has to cover the indirect
--   ways of doing it: a manager may not change the email or the status of
--   another one, nor touch a pending invitation to the role.

drop trigger guard_user_single_manager on public.users;
drop function private.guard_single_manager();
drop function public.admin_set_centre_manager(text, text, text);

-- Gestores manage the secretaria and professor roles of their own centres.
-- Granting or removing the Gestor principal role, changing the email or status
-- of someone else who holds it, and changing users outside the centres one
-- manages, needs a platform administrator.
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
        raise exception 'Only platform administrators choose the Gestores principais of centre %.', centre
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
      if before_roles ->> centre = 'gestor'
        and lower(old.email) is distinct from private.current_email() then
        raise exception 'Only platform administrators change the email or status of a Gestor principal.'
          using errcode = '42501';
      end if;
    end loop;
  end if;
  return coalesce(new, old);
end;
$$;

-- Invitations to the Gestor principal role belong to platform administrators:
-- nobody else creates, changes or removes them.
create or replace function private.guard_invitation() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null
    or current_setting('app.session_bootstrap', true) = 'on'
    or private.is_platform_admin() then
    return coalesce(new, old);
  end if;
  if (tg_op <> 'DELETE' and new.role_id = 'gestor')
    or (tg_op <> 'INSERT' and old.role_id = 'gestor') then
    raise exception 'Only platform administrators invite the Gestores principais of centre %.',
      coalesce(new.centre_id, old.centre_id)
      using errcode = '42501';
  end if;
  return coalesce(new, old);
end;
$$;

drop trigger guard_invitation on public.user_invitations;
create trigger guard_invitation before insert or update or delete on public.user_invitations
  for each row execute function private.guard_invitation();

-- Makes the people in p_managers ([{"email", "name"}]) the Gestores principais
-- of p_centre. Managers no longer listed stay in the centre as secretaria.
-- People without an account get an invitation.
create function public.admin_set_centre_managers(p_centre text, p_managers jsonb)
returns void
language plpgsql volatile security definer set search_path = '' as $$
declare
  emails text[];
  manager record;
  actor text;
begin
  if not private.is_platform_admin() then
    raise exception 'Only platform administrators choose the Gestores principais.'
      using errcode = '42501';
  end if;
  if not exists (select 1 from public.centres c where c.id = p_centre) then
    raise exception 'No centre with id %.', p_centre using errcode = '22023';
  end if;
  if jsonb_typeof(p_managers) is distinct from 'array' then
    raise exception 'The managers must be a list.' using errcode = '22023';
  end if;
  select array_agg(distinct lower(trim(coalesce(item ->> 'email', '')))) into emails
  from jsonb_array_elements(p_managers) item;
  if emails is null then
    raise exception 'Every centre needs a Gestor principal.' using errcode = '22023';
  end if;
  if exists (
    select 1 from unnest(emails) email
    where email !~ '^[^\s@]+@[^\s@]+\.[^\s@]{2,}$' or length(email) > 120
  ) then
    raise exception 'Invalid email for a Gestor principal.' using errcode = '22023';
  end if;
  -- One change of a centre's managers at a time.
  perform private.lock_centre_manager(p_centre);

  update public.users
  set centre_roles = (centre_roles::jsonb || jsonb_build_object(p_centre, 'secretaria'))::json
  where centre_roles::jsonb ->> p_centre = 'gestor'
    and not lower(email) = any (emails);
  update public.users
  set centre_roles = (centre_roles::jsonb || jsonb_build_object(p_centre, 'gestor'))::json
  where centre_roles::jsonb ->> p_centre is distinct from 'gestor'
    and lower(email) = any (emails);

  -- What remains are the pending invitations of listed people without an
  -- account, and the invitations to other roles.
  delete from public.user_invitations i
  where i.centre_id = p_centre
    and (
      (coalesce(i.role_id, '') = 'gestor') <> (lower(i.email) = any (emails))
      or exists (
        select 1 from public.users u
        where lower(u.email) = lower(i.email) and lower(u.email) = any (emails)
      )
    );

  actor := coalesce(
    (select nullif(u.name, '') from public.users u where lower(u.email) = private.current_email()),
    private.current_email()
  );
  for manager in
    select distinct on (email) email, name
    from (
      select lower(trim(item ->> 'email')) as email, nullif(trim(coalesce(item ->> 'name', '')), '') as name
      from jsonb_array_elements(p_managers) item
    ) listed
    where not exists (select 1 from public.users u where lower(u.email) = listed.email)
      and not exists (
        select 1 from public.user_invitations i
        where i.centre_id = p_centre and lower(i.email) = listed.email
      )
    order by email, name
  loop
    insert into public.user_invitations (centre_id, email, name, role_id, sent_label, invited_by_name)
    values (
      p_centre, manager.email, manager.name, 'gestor',
      to_char(now() at time zone 'Africa/Maputo', 'DD/MM/YYYY'), actor
    );
  end loop;
end;
$$;

revoke execute on function public.admin_set_centre_managers(text, jsonb) from public, anon;
grant execute on function public.admin_set_centre_managers(text, jsonb) to authenticated;

-- Session bootstrap (GET /users/self): an invitation to be a Gestor principal
-- no longer lapses when the centre already has one. Otherwise unchanged.
create or replace function private.session_self_member() returns json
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
