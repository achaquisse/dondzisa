-- The day each payment was registered. Until January 2027 the app wrote the
-- same date, "01 Out 2026", on every receipt and discount.
--
-- Receipt numbers stay as they are: they were already handed out.

-- "02 Jan 2027", as the app writes dates (isoLabel in src/data/tuition.ts).
create function private.date_label(p_at timestamptz) returns text
language sql stable set search_path = '' as $$
  select to_char(day, 'DD ')
    || ('{Jan,Fev,Mar,Abr,Mai,Jun,Jul,Ago,Set,Out,Nov,Dez}'::text[])[extract(month from day)::int]
    || to_char(day, ' YYYY')
  from (select p_at at time zone 'Africa/Maputo') as local(day);
$$;

-- A cancelled payment left its receipt behind, which a later payment of the
-- same charge took over: the payment says when it was made.
update public.charge_receipts r
set payment_date_label = private.date_label(coalesce(
  (select p.created_at from public.paid_charges p
   where p.centre_id = r.centre_id and p.id = r.id),
  r.created_at
))
where r.payment_date_label = '01 Out 2026';

update public.charge_discounts
set granted_on_label = private.date_label(created_at)
where granted_on_label = '01 Out 2026';

-- Browsers still running the previous version of the app keep writing the
-- fixed date until they are reloaded.
create function private.fix_payment_date() returns trigger
language plpgsql set search_path = '' as $$
declare
  label constant text := tg_argv[0];
begin
  if to_jsonb(new) ->> label = '01 Out 2026' then
    new := jsonb_populate_record(new, jsonb_build_object(label, coalesce(
      case when tg_op = 'UPDATE' then to_jsonb(old) ->> label end,
      private.date_label(now())
    )));
  end if;
  return new;
end;
$$;

create trigger fix_payment_date before insert or update on public.charge_receipts
  for each row execute function private.fix_payment_date('payment_date_label');
create trigger fix_payment_date before insert or update on public.charge_discounts
  for each row execute function private.fix_payment_date('granted_on_label');
