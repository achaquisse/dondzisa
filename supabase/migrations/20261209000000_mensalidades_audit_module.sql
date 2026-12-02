-- The app calls monthly tuition "mensalidades" (formerly "propinas"): changes
-- to payments, receipts, waivers, discounts and reversals are recorded in the
-- audit trail under the module "Mensalidades". Earlier events keep their label.

do $$
declare
  entry record;
begin
  for entry in select * from (values
    ('paid_charges', 'paid-charges'),
    ('charge_receipts', 'charge-receipts'),
    ('waived_charges', 'waived-charges'),
    ('charge_discounts', 'charge-discounts'),
    ('payment_reversals', 'payment-reversals'),
    ('receipt_counters', 'receipt-counters')
  ) as t(tbl, collection) loop
    execute format('drop trigger if exists audit_change on public.%I', entry.tbl);
    execute format(
      'create trigger audit_change after insert or update or delete on public.%I for each row execute function private.audit_change(%L, %L)',
      entry.tbl, entry.collection, 'Mensalidades'
    );
  end loop;
end;
$$;
