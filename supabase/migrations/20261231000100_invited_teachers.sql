-- Classes of teachers who have not accepted their invitation yet, and the last
-- login of each user.
--
-- * A class may be assigned to a pending invitation: classes.teacher_id then
--   holds the invitation's id. The classes go to the account that accepts it,
--   and are left without a teacher when the invitation is withdrawn.
-- * users.last_login_at replaces the "Agora" label, which every login wrote
--   and nothing ever changed back. It is null until the first login.
--
-- users.last_seen_label is no longer read or written. It stays for browsers
-- still running the previous version of the app, which send it.

-- ---------------------------------------------------------------------------
-- Last login
-- ---------------------------------------------------------------------------

alter table public.users add column last_login_at timestamptz;

update public.users u
set last_login_at = logins.last_at
from (
  select user_id, max(signed_in_at) as last_at
  from public.sign_ins
  where user_id is not null
  group by user_id
) logins
where logins.user_id = u.id;

drop trigger touch_last_seen on public.sign_ins;
drop function private.touch_last_seen();

-- session_self() records one sign-in per session.
create function private.record_last_login() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.users
  set last_login_at = greatest(last_login_at, new.signed_in_at)
  where id = new.user_id;
  return null;
end;
$$;

create trigger record_last_login after insert on public.sign_ins
  for each row execute function private.record_last_login();

-- ---------------------------------------------------------------------------
-- Classes of invited teachers
-- ---------------------------------------------------------------------------

-- The account behind each accepted invitation. A browser that loaded the
-- centre before the invitation was accepted still knows the teacher by the
-- invitation's id, and sends it back whenever it saves one of their classes.
create table private.accepted_invitations (
  centre_id text not null references public.centres (id) on delete cascade on update cascade,
  invitation_id text not null,
  user_id text not null references public.users (id) on delete cascade on update cascade,
  primary key (centre_id, invitation_id)
);

-- An invitation is deleted when it is accepted (session_self gives the account
-- its role first) or withdrawn.
create function private.settle_invitation() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  member public.users;
begin
  -- The centre itself is being deleted.
  if not exists (select 1 from public.centres c where c.id = old.centre_id) then
    return null;
  end if;
  select * into member from public.users u
  where lower(u.email) = lower(old.email)
    and u.centre_roles::jsonb ->> old.centre_id in ('gestor', 'professor');
  if member.id is not null then
    insert into private.accepted_invitations (centre_id, invitation_id, user_id)
    values (old.centre_id, old.id, member.id)
    on conflict (centre_id, invitation_id) do update set user_id = excluded.user_id;
    -- resolve_teacher() writes the account's id and name.
    update public.classes set teacher_id = teacher_id
    where centre_id = old.centre_id and teacher_id = old.id;
  else
    update public.classes set teacher_id = '', teacher_name = 'Sem professor'
    where centre_id = old.centre_id and teacher_id = old.id;
  end if;
  return null;
end;
$$;

create trigger settle_invitation after delete on public.user_invitations
  for each row execute function private.settle_invitation();

create function private.resolve_teacher() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  member public.users;
begin
  select u.* into member
  from private.accepted_invitations a
  join public.users u on u.id = a.user_id
  where a.centre_id = new.centre_id and a.invitation_id = new.teacher_id;
  if member.id is not null then
    new.teacher_id := member.id;
    new.teacher_name := coalesce(nullif(member.name, ''), member.email);
  end if;
  return new;
end;
$$;

create trigger resolve_teacher before insert or update of teacher_id on public.classes
  for each row execute function private.resolve_teacher();
