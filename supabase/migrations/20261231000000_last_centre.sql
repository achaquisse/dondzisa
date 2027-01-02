-- The centre each user was last in, so that signing in on any device opens
-- it. The app saves it when the user enters or changes centre.

create table private.last_centres (
  user_id text primary key references public.users (id) on delete cascade on update cascade,
  centre_id text not null references public.centres (id) on delete cascade on update cascade,
  updated_at timestamptz not null default now()
);

-- Remembers p_centre for the signed-in user. Only a centre where they hold a
-- role of their own: not one an administrator is accessing.
create function public.set_last_centre(p_centre text) returns void
language plpgsql volatile security definer set search_path = '' as $$
declare
  member public.users := private.current_user_record();
begin
  if member.id is null or not exists (
    select 1 from public.centres c
    where c.id = p_centre
      and c.status is distinct from 'archived'
      and member.centre_roles::jsonb ? c.id
  ) then
    raise exception 'The account has no role in the learning centre "%".', p_centre
      using errcode = '42501';
  end if;
  insert into private.last_centres (user_id, centre_id)
  values (member.id, p_centre)
  on conflict (user_id) do update
    set centre_id = excluded.centre_id,
        updated_at = now();
end;
$$;

revoke all on function public.set_last_centre(text) from public, anon;
grant execute on function public.set_last_centre(text) to authenticated;

-- The session payload names the last centre, while the user still has a role
-- there. Otherwise unchanged.
create or replace function public.session_self() returns json
language plpgsql volatile security definer set search_path = '' as $$
declare
  base jsonb := private.session_self_member()::jsonb;
  access private.admin_access := private.my_admin_access();
  centre public.centres;
  others jsonb;
  v_last text;
begin
  if base ->> 'status' = 'ok' then
    select l.centre_id into v_last
    from private.last_centres l
    where l.user_id = base ->> 'id'
      and exists (
        select 1 from jsonb_array_elements(base -> 'centres') item
        where item ->> 'id' = l.centre_id
      );
    if v_last is not null then
      base := base || jsonb_build_object('last_centre', v_last);
    end if;
  end if;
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
