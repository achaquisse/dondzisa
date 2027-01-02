-- Invitations sent by email, by the send-invitation Edge Function.
--
-- * emailed_at is when the last email with the invitation went out; null while
--   none did, as with every invitation made before. Only the Edge Function
--   writes it. sent_at is when the invitation was made.
-- * can_send_invitation() tells the Edge Function whether the signed-in user
--   may send one: a Gestor principal of the centre, or a platform
--   administrator, who alone invites the Gestores principais.

alter table public.user_invitations add column emailed_at timestamptz;

create function public.can_send_invitation(p_centre text, p_invitation text)
returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.user_invitations i
    where i.centre_id = p_centre and i.id = p_invitation
      and (
        private.is_platform_admin()
        or (
          i.role_id <> 'gestor'
          and i.centre_id in (select private.my_centres('{gestor}'))
        )
      )
  );
$$;

revoke execute on function public.can_send_invitation(text, text) from public, anon;
grant execute on function public.can_send_invitation(text, text) to authenticated;
