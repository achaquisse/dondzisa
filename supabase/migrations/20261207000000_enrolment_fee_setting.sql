-- The annual enrolment fee is configured by each centre's Gestor principal in
-- Definições → Matrícula (centre_settings), no longer by the platform
-- administrators when they create or edit a centre.
--
-- * centre_settings.enrolment_fee_amount / enrolment_fee_currency: the fee
--   charged for each enrolled year.
-- * centres.enrolment_fee_amount / enrolment_fee_currency become optional and
--   are only read while a centre has not set its fee in centre_settings.

alter table public.centre_settings
  add column enrolment_fee_amount numeric(12, 2) check (enrolment_fee_amount between 0 and 100000),
  add column enrolment_fee_currency char(3) check (enrolment_fee_currency ~ '^[A-Z]{3}$');

alter table public.centres
  alter column enrolment_fee_amount drop not null,
  alter column enrolment_fee_currency drop not null;
