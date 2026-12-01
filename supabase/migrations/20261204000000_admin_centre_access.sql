-- Platform administrators may access (impersonate) a learning centre.
--
-- An administrator starts an access to one centre at a time from the
-- /administrator area. While it lasts (at most ACCESS_HOURS, or until they
-- end it) they hold the Gestor principal role in that centre: every policy,
-- which goes through private.my_roles(), applies unchanged. Starting and
-- ending an access are written to the centre's audit trail, and what they do
-- meanwhile is audited under their name as usual.

create table private.admin_access (
  email text primary key check (email = lower(email)),
  centre_id text not null references public.centres (id) on delete cascade on update cascade,
  started_at timestamptz not null default now(),
  expires_at timestamptz not null
);

-- The active access of the signed-in administrator, if any.
create function private.my_admin_access() returns private.admin_access
language sql stable security definer set search_path = '' as $$
  select a.*
  from private.admin_access a
  join public.centres c on c.id = a.centre_id and c.status is distinct from 'archived'
  where a.email = private.current_email()
    and a.expires_at > now()
    and private.is_platform_admin();
$$;

-- (centre, role) pairs of the signed-in user: their own roles plus, during an
-- administrator's access, the Gestor principal role in that centre.
create or replace function private.my_roles() returns table (centre_id text, role text)
language sql stable security definer set search_path = '' as $$
  select r.key, r.value
  from public.users u
  cross join lateral jsonb_each_text(u.centre_roles::jsonb) r
  join public.centres c on c.id = r.key and c.status is distinct from 'archived'
  where lower(u.email) = private.current_email() and u.status = 'active'
  union
  select a.centre_id, 'gestor'
  from private.my_admin_access() a
  where a.centre_id is not null;
$$;

-- Writes an access event to the centre's audit trail.
create function private.audit_admin_access(p_centre text, p_description text)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  actor public.users := private.current_user_record();
begin
  insert into public.audit_events (
    centre_id, occurred_at, user_name, action, module_label, description,
    value_before, value_after, ip_address, device_label
  ) values (
    p_centre,
    date_trunc('minute', now() at time zone 'Africa/Maputo'),
    coalesce(nullif(actor.name, ''), private.current_email()),
    'perm',
    'Centros e acessos',
    p_description,
    '',
    '',
    left(coalesce(trim(split_part(private.request_header('x-forwarded-for'), ',', 1)), ''), 45),
    private.device_label()
  );
end;
$$;

-- Starts (or moves) the administrator's access to p_centre.
create function public.admin_start_access(p_centre text) returns json
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_email text := private.current_email();
  previous private.admin_access;
  access private.admin_access;
begin
  if not private.is_platform_admin() then
    raise exception 'Only platform administrators may access a centre.'
      using errcode = '42501';
  end if;
  if not exists (
    select 1 from public.centres c
    where c.id = p_centre and c.status is distinct from 'archived'
  ) then
    raise exception 'The centre "%" does not exist or is archived.', p_centre
      using errcode = 'P0002';
  end if;
  select * into previous from private.admin_access where email = v_email;
  if previous.centre_id is not null and previous.centre_id <> p_centre
     and previous.expires_at > now() then
    perform private.audit_admin_access(previous.centre_id, 'Acesso de administrador terminado');
  end if;
  insert into private.admin_access (email, centre_id, started_at, expires_at)
  values (v_email, p_centre, now(), now() + interval '4 hours')
  on conflict (email) do update
    set centre_id = excluded.centre_id,
        started_at = excluded.started_at,
        expires_at = excluded.expires_at
  returning * into access;
  perform private.audit_admin_access(p_centre, 'Acesso de administrador iniciado');
  return json_build_object(
    'centre_id', access.centre_id,
    'started_at', to_char(access.started_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'),
    'expires_at', to_char(access.expires_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"')
  );
end;
$$;

-- Ends the administrator's access (if any).
create function public.admin_end_access() returns void
language plpgsql volatile security definer set search_path = '' as $$
declare
  ended private.admin_access;
begin
  delete from private.admin_access
  where email = private.current_email()
  returning * into ended;
  if ended.centre_id is not null and ended.expires_at > now() then
    perform private.audit_admin_access(ended.centre_id, 'Acesso de administrador terminado');
  end if;
end;
$$;

revoke all on function public.admin_start_access(text) from public, anon;
revoke all on function public.admin_end_access() from public, anon;
grant execute on function public.admin_start_access(text) to authenticated;
grant execute on function public.admin_end_access() to authenticated;
grant execute on function private.my_admin_access() to authenticated;

-- The session payload names the centre being accessed and lists it with the
-- Gestor principal role: the previous session_self() is kept as the member
-- view and wrapped.
alter function public.session_self() rename to session_self_member;
alter function public.session_self_member() set schema private;

create function public.session_self() returns json
language plpgsql volatile security definer set search_path = '' as $$
declare
  base jsonb := private.session_self_member()::jsonb;
  access private.admin_access := private.my_admin_access();
  centre public.centres;
  others jsonb;
begin
  if access.centre_id is null or base ->> 'status' <> 'ok' then
    return base::json;
  end if;
  select * into centre from public.centres where id = access.centre_id;
  select coalesce(jsonb_agg(item), '[]'::jsonb) into others
  from jsonb_array_elements(coalesce(base -> 'centres', '[]'::jsonb)) item
  where item ->> 'id' <> access.centre_id;
  return (
    base
    || jsonb_build_object(
      'centres',
      others || jsonb_build_array(jsonb_build_object(
        'id', centre.id,
        'name', centre.name,
        'city', coalesce(centre.city, ''),
        'role', 'gestor',
        'access', true
      )),
      'access', jsonb_build_object(
        'centre_id', centre.id,
        'centre_name', centre.name,
        'expires_at', to_char(access.expires_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"')
      )
    )
  )::json;
end;
$$;

revoke all on function public.session_self() from public, anon;
grant execute on function public.session_self() to authenticated;
