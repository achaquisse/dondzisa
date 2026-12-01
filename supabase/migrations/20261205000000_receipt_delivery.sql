-- Direct delivery of payment receipts by email (Resend) and WhatsApp (Twilio).
--
-- * centre_settings gains the centre's preferences (readable by every role):
--   which channels are on, the sender address / number and who receives
--   WhatsApp receipts.
-- * Provider credentials live in private.centre_messaging_credentials, which
--   the Data API cannot reach. The Gestor principal writes them through
--   set_messaging_credentials() and reads back only a hint; the send-receipt
--   Edge Function (service role) reads them with messaging_credentials_for_send().
-- * charge_receipts records to whom and when each receipt was sent. The
--   payment method is no longer recorded (it is managed outside the platform);
--   the old column is kept for history.
-- * Receipt PDFs sent by WhatsApp are uploaded to the private "receipts"
--   bucket so Twilio can fetch them through a signed URL.

alter table public.centre_settings
  add column receipt_email_enabled boolean,
  add column receipt_email_from text check (length(receipt_email_from) <= 254),
  add column receipt_whatsapp_enabled boolean,
  add column receipt_whatsapp_from text check (length(receipt_whatsapp_from) <= 20),
  add column receipt_recipient text check (receipt_recipient in ('guardian', 'student', 'both'));

alter table public.charge_receipts
  add column email_sent_to text,
  add column email_sent_at text,
  add column whatsapp_sent_to text,
  add column whatsapp_sent_at text;

create table private.centre_messaging_credentials (
  centre_id text not null references public.centres (id) on delete cascade on update cascade,
  provider text not null check (provider in ('resend', 'twilio')),
  secret jsonb not null,
  hint text not null,
  updated_by text,
  updated_at timestamptz not null default now(),
  primary key (centre_id, provider)
);

revoke all on private.centre_messaging_credentials from public, anon, authenticated;

-- Saves (p_values) or removes (null) a provider's credentials. Gestor only.
create function public.set_messaging_credentials(
  p_centre text,
  p_provider text,
  p_values jsonb
) returns json
language plpgsql security definer set search_path = '' as $$
declare
  v_hint text;
  v_at timestamptz := now();
begin
  if p_centre is null or p_centre not in (select private.my_centres('{gestor}')) then
    raise exception 'Only the Gestor principal manages messaging credentials'
      using errcode = '42501';
  end if;
  if p_provider not in ('resend', 'twilio') then
    raise exception 'Unknown provider %', p_provider using errcode = '22023';
  end if;
  if p_values is null then
    delete from private.centre_messaging_credentials
      where centre_id = p_centre and provider = p_provider;
    update public.centre_settings
      set receipt_email_enabled = case when p_provider = 'resend' then false else receipt_email_enabled end,
          receipt_whatsapp_enabled = case when p_provider = 'twilio' then false else receipt_whatsapp_enabled end
      where centre_id = p_centre;
    return json_build_object('configured', false, 'hint', '', 'updated_at', null);
  end if;
  if p_provider = 'resend' then
    if coalesce(p_values ->> 'api_key', '') !~ '^re_\S{4,}$' then
      raise exception 'api_key is invalid' using errcode = '22023';
    end if;
    v_hint := '…' || right(p_values ->> 'api_key', 4);
    p_values := jsonb_build_object('api_key', p_values ->> 'api_key');
  else
    if coalesce(p_values ->> 'account_sid', '') !~ '^AC[0-9a-fA-F]{32}$'
       or length(coalesce(p_values ->> 'auth_token', '')) < 8 then
      raise exception 'account_sid or auth_token is invalid' using errcode = '22023';
    end if;
    v_hint := '…' || right(p_values ->> 'account_sid', 4);
    p_values := jsonb_build_object(
      'account_sid', p_values ->> 'account_sid',
      'auth_token', p_values ->> 'auth_token'
    );
  end if;
  insert into private.centre_messaging_credentials as c
    (centre_id, provider, secret, hint, updated_by, updated_at)
  values (p_centre, p_provider, p_values, v_hint, private.current_email(), v_at)
  on conflict (centre_id, provider) do update
    set secret = excluded.secret, hint = excluded.hint,
        updated_by = excluded.updated_by, updated_at = excluded.updated_at;
  return json_build_object(
    'configured', true,
    'hint', v_hint,
    'updated_at', to_char(v_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"')
  );
end;
$$;

-- Which providers are configured (never the secrets). Gestor only.
create function public.messaging_credentials_status(p_centre text) returns json
language plpgsql stable security definer set search_path = '' as $$
declare
  v_result json;
begin
  if p_centre is null or p_centre not in (select private.my_centres('{gestor}')) then
    raise exception 'Only the Gestor principal reads messaging credentials'
      using errcode = '42501';
  end if;
  select json_object_agg(p.provider, json_build_object(
      'configured', c.provider is not null,
      'hint', coalesce(c.hint, ''),
      'updated_at', to_char(c.updated_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"')
    ))
    into v_result
    from (values ('resend'), ('twilio')) as p(provider)
    left join private.centre_messaging_credentials c
      on c.centre_id = p_centre and c.provider = p.provider;
  return v_result;
end;
$$;

-- Whether the signed-in user may send receipts of the centre (billing roles).
create function public.can_send_receipts(p_centre text) returns boolean
language sql stable security definer set search_path = '' as $$
  select p_centre in (select private.my_centres('{gestor,secretaria,financeiro}'));
$$;

-- The credentials the send-receipt Edge Function uses. Service role only.
create function public.messaging_credentials_for_send(p_centre text, p_provider text)
returns jsonb
language sql stable security definer set search_path = '' as $$
  select secret from private.centre_messaging_credentials
  where centre_id = p_centre and provider = p_provider;
$$;

revoke execute on function public.set_messaging_credentials(text, text, jsonb) from public, anon;
revoke execute on function public.messaging_credentials_status(text) from public, anon;
revoke execute on function public.can_send_receipts(text) from public, anon;
revoke execute on function public.messaging_credentials_for_send(text, text) from public, anon, authenticated;
grant execute on function public.set_messaging_credentials(text, text, jsonb) to authenticated;
grant execute on function public.messaging_credentials_status(text) to authenticated;
grant execute on function public.can_send_receipts(text) to authenticated;
grant execute on function public.messaging_credentials_for_send(text, text) to service_role;

-- Receipt PDFs for WhatsApp delivery; written and signed by the Edge Function.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('receipts', 'receipts', false, 2097152, array['application/pdf'])
on conflict (id) do nothing;
