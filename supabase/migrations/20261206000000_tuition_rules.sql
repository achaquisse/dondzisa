-- Monthly tuition follows the course and the class period, and each centre
-- configures which months are not charged and the fines on late tuition.
--
-- * courses.duration_months: the course length in months (the tuition is the
--   course price, charged monthly for the months of each class period).
-- * centre_settings gains the centre's tuition rules (Gestor principal):
--   - tuition_due_day: day of the month each tuition is due;
--   - tuition_cutoff_day: "middle of the month" used by the rules below;
--   - tuition_skip_before_enrolment: months before the enrolment are not charged;
--   - tuition_skip_late_start_month: the month a student enrols (or the class
--     starts) after the cutoff day is not charged;
--   - tuition_skip_early_end_month: the month a class ends before the cutoff
--     day is not charged;
--   - fines_enabled, fine_percent, fine_after_days: a fine of fine_percent of
--     the tuition is added when it is still unpaid fine_after_days after its
--     due date.
-- The enrolment date of a class enrolment (enrolled_on) and the fine paid with
-- a tuition (fine_amount) are kept in the existing json values.

alter table public.courses
  add column duration_months integer check (duration_months between 1 and 60);

alter table public.centre_settings
  add column tuition_due_day integer check (tuition_due_day between 1 and 28),
  add column tuition_cutoff_day integer check (tuition_cutoff_day between 1 and 31),
  add column tuition_skip_before_enrolment boolean,
  add column tuition_skip_late_start_month boolean,
  add column tuition_skip_early_end_month boolean,
  add column fines_enabled boolean,
  add column fine_percent numeric check (fine_percent between 0 and 100),
  add column fine_after_days integer check (fine_after_days between 0 and 365);
