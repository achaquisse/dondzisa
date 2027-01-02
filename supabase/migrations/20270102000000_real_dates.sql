-- When each invitation was sent, and when and by whom each charge was
-- cancelled. The app showed a fixed date (and name) for both.
--
-- user_invitations.sent_label is no longer read or written. It stays for
-- browsers still running the previous version of the app, which send it.

-- Existing invitations count as sent when they were created: the date of a
-- later "Reenviar" was never recorded.
alter table public.user_invitations add column sent_at timestamptz;
update public.user_invitations set sent_at = created_at;
-- Invitations made by admin_set_centre_managers() do not name the column.
alter table public.user_invitations alter column sent_at set default now();

-- Who cancelled the existing charges, and their notes, were never recorded.
alter table public.waived_charges
  add column waived_at timestamptz,
  add column waived_by_name text,
  add column note text;
update public.waived_charges set waived_at = created_at;
