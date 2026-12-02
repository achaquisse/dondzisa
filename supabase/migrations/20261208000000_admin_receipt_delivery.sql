-- The direct delivery of receipts is set up by the platform administrators,
-- per centre, in /administrator: the sender email address (Resend), the
-- WhatsApp sender number (Twilio) and the providers' credentials. The centre's
-- Gestor principal only switches each channel on or off and chooses who
-- receives the receipts (Definições → Matrícula).
--
-- * set_messaging_credentials() and messaging_credentials_status() are open
--   to platform administrators too (the Gestor keeps reading the status, to
--   know whether a channel can be switched on).
-- * admin_receipt_delivery() reads, and admin_set_receipt_senders() writes,
--   the sender address and number of a centre.

create or replace function public.set_messaging_credentials(
  p_centre text,
  p_provider text,
  p_values jsonb
) returns json
language plpgsql security definer set search_path = '' as $$
declare
  v_hint text;
  v_at timestamptz := now();
begin
  if p_centre is null
     or not (private.is_platform_admin()
             and exists (select 1 from public.centres where id = p_centre)) then
    raise exception 'Only platform administrators manage messaging credentials'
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

create or replace function public.messaging_credentials_status(p_centre text) returns json
language plpgsql stable security definer set search_path = '' as $$
declare
  v_result json;
begin
  if p_centre is null
     or not (p_centre in (select private.my_centres('{gestor}'))
             or private.is_platform_admin()) then
    raise exception 'Only the Gestor principal or a platform administrator reads messaging credentials'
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

-- The sender address and number of a centre. Platform administrators only.
create function public.admin_receipt_delivery(p_centre text) returns json
language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.is_platform_admin() then
    raise exception 'Only platform administrators read the receipt senders'
      using errcode = '42501';
  end if;
  if not exists (select 1 from public.centres where id = p_centre) then
    raise exception 'Unknown centre %', p_centre using errcode = 'P0002';
  end if;
  return (
    select json_build_object(
      'email_from', coalesce(s.receipt_email_from, ''),
      'whatsapp_from', coalesce(s.receipt_whatsapp_from, '')
    )
    from (select 1) as one
    left join public.centre_settings s
      on s.centre_id = p_centre and s.id = 'default'
  );
end;
$$;

-- Saves the sender address and number of a centre; a channel whose sender is
-- removed is switched off. Platform administrators only.
create function public.admin_set_receipt_senders(
  p_centre text,
  p_email_from text,
  p_whatsapp_from text
) returns json
language plpgsql security definer set search_path = '' as $$
declare
  v_email text := coalesce(trim(p_email_from), '');
  v_whatsapp text := coalesce(trim(p_whatsapp_from), '');
begin
  if not private.is_platform_admin() then
    raise exception 'Only platform administrators set the receipt senders'
      using errcode = '42501';
  end if;
  if not exists (select 1 from public.centres where id = p_centre) then
    raise exception 'Unknown centre %', p_centre using errcode = 'P0002';
  end if;
  if v_email <> '' and v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    raise exception 'email_from is invalid' using errcode = '22023';
  end if;
  if v_whatsapp <> '' and v_whatsapp !~ '^\+\d{8,15}$' then
    raise exception 'whatsapp_from is invalid' using errcode = '22023';
  end if;
  insert into public.centre_settings as s
    (centre_id, id, receipt_email_from, receipt_whatsapp_from)
  values (p_centre, 'default', v_email, v_whatsapp)
  on conflict (centre_id, id) do update
    set receipt_email_from = excluded.receipt_email_from,
        receipt_whatsapp_from = excluded.receipt_whatsapp_from,
        receipt_email_enabled = case when excluded.receipt_email_from = ''
          then false else s.receipt_email_enabled end,
        receipt_whatsapp_enabled = case when excluded.receipt_whatsapp_from = ''
          then false else s.receipt_whatsapp_enabled end;
  return json_build_object('email_from', v_email, 'whatsapp_from', v_whatsapp);
end;
$$;

revoke execute on function public.admin_receipt_delivery(text) from public, anon;
revoke execute on function public.admin_set_receipt_senders(text, text, text) from public, anon;
grant execute on function public.admin_receipt_delivery(text) to authenticated;
grant execute on function public.admin_set_receipt_senders(text, text, text) to authenticated;
