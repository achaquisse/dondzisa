-- Attendance marks now carry their session date in the id:
--   "<YYYY-MM-DD>:<class id>:<student id>" -> status (P, F, A, J).
-- No row means "not marked". The per-day history table and the trigger that
-- filled it from undated marks are no longer needed: history is the marks.

drop trigger if exists record_attendance on public.attendance_marks;
drop function if exists private.record_attendance();
drop table if exists public.attendance_history;

-- Undated marks from the previous model cannot be placed on a day.
delete from public.attendance_marks
where id !~ '^\d{4}-\d{2}-\d{2}:[^:]+:[^:]+$';

alter table public.attendance_marks
  add constraint attendance_marks_id_format
    check (id ~ '^\d{4}-\d{2}-\d{2}:[^:]+:[^:]+$'),
  alter column status set not null;

create index attendance_marks_student on public.attendance_marks
  (centre_id, (split_part(id, ':', 3)));
