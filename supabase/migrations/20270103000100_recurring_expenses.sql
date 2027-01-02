-- Recurring expenses are registered every month, as "expected" expenses to
-- confirm, turn into a debt or cancel. They only counted in forecasts.
--
-- The app calls generate_recurring_expenses() when a centre's expenses are
-- first read in a month (src/data/supabase/server.ts).

-- Internal: the first day of the last month already handled.
alter table public.recurring_expenses add column generated_until date;

-- The app saved the first expense of a recurring one before the recurring
-- one itself, under an id that never existed. Both were saved together.
update public.expenses e
set recurring_expense_id = own.recurring_id
from (
  select distinct on (x.centre_id, x.id) x.centre_id, x.id, r.id as recurring_id
  from public.expenses x
  join public.recurring_expenses r
    on r.centre_id = x.centre_id
    and r.title is not distinct from x.title
    and r.category is not distinct from x.category
    and r.supplier is not distinct from x.supplier
    and r.created_at between x.created_at - interval '1 hour' and x.created_at + interval '1 hour'
  where x.recurring_expense_id ~ '^r\d{13}$'
    and not exists (
      select 1 from public.recurring_expenses known
      where known.centre_id = x.centre_id and known.id = x.recurring_expense_id
    )
  order by x.centre_id, x.id, abs(extract(epoch from r.created_at - x.created_at))
) as own
where e.centre_id = own.centre_id and e.id = own.id;

-- The existing ones are generated from this month on: the months before it
-- are closed, and only the centre knows which of them were paid.
update public.recurring_expenses
set generated_until =
  (date_trunc('month', now() at time zone 'Africa/Maputo') - interval '1 month')::date;

-- Registers the recurring expenses still missing up to this month; returns
-- how many. Only for those who register the centre's expenses: for others it
-- does nothing.
create function public.generate_recurring_expenses(p_centre text) returns integer
language plpgsql volatile security invoker set search_path = '' as $$
declare
  this_month constant date := date_trunc('month', now() at time zone 'Africa/Maputo')::date;
  previous constant text := current_setting('app.session_bootstrap', true);
  item record;
  first_month date;
  from_month date;
  added integer;
  total integer := 0;
begin
  if not exists (
    select 1 from private.my_centres('{gestor,secretaria,financeiro}') as centre
    where centre = p_centre
  ) then
    return 0;
  end if;
  -- Bookkeeping, not a user action: keep it out of the audit trail.
  perform set_config('app.session_bootstrap', 'on', true);
  for item in
    select * from public.recurring_expenses r
    where r.centre_id = p_centre
      and (r.generated_until is null or r.generated_until < this_month)
    order by r.seq
    -- Two people opening the app at once: the second one waits, and skips.
    for update
  loop
    if item.active is not true then
      -- Paused: resuming it registers the month it is resumed in.
      update public.recurring_expenses
      set generated_until = greatest(generated_until, (this_month - interval '1 month')::date)
      where centre_id = p_centre and id = item.id;
      continue;
    end if;

    select date_trunc('month', min(e.due_date))::date into first_month
    from public.expenses e
    where e.centre_id = p_centre and e.recurring_expense_id = item.id;
    -- It starts with the expense registered together with it, which may still
    -- be on its way; without one, in the month after.
    if first_month is null and item.generated_until is null then
      first_month := (date_trunc('month', item.created_at at time zone 'Africa/Maputo') + interval '1 month')::date;
      continue when first_month > this_month;
    end if;
    -- A first expense dated long ago does not bring years of them.
    from_month := greatest(
      first_month,
      (item.generated_until + interval '1 month')::date,
      (this_month - interval '11 months')::date
    );

    insert into public.expenses (
      centre_id, title, category, supplier, amount_amount, amount_currency,
      due_date, payment_method, reference, recurring_expense_id, status,
      reason, note, notes, documents
    )
    select
      p_centre, item.title, item.category, item.supplier, item.amount_amount, item.amount_currency,
      -- Day 31 is the last day of shorter months.
      least(
        month::date + coalesce(item.day_of_month, 1) - 1,
        (month + interval '1 month' - interval '1 day')::date
      ),
      '', '', item.id, 'expected', '', '', '', '[]'
    from generate_series(from_month::timestamp, this_month::timestamp, interval '1 month') as month
    where not exists (
      select 1 from public.expenses e
      where e.centre_id = p_centre and e.recurring_expense_id = item.id
        and e.due_date >= month::date and e.due_date < (month + interval '1 month')::date
    )
    order by month;
    get diagnostics added = row_count;
    total := total + added;

    update public.recurring_expenses set generated_until = this_month
    where centre_id = p_centre and id = item.id;
  end loop;
  perform set_config('app.session_bootstrap', coalesce(previous, ''), true);
  return total;
end;
$$;

revoke execute on function public.generate_recurring_expenses(text) from public, anon;
grant execute on function public.generate_recurring_expenses(text) to authenticated;
