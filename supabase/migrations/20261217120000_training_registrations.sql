-- Tech training centre: course registrations live alongside event and first-visit registrations,
-- so staff see them in the same dashboard tab (filtered by course) and CSV export.
--   kind        'training'
--   event_key   'training:<course id>'   (event_title holds the course name)
--   details     the registrant's answers: class time, computer experience, laptop
-- Visitors still may only insert, never read back; retention (180 days) is unchanged.

alter table public.registrations drop constraint registrations_kind_check;
alter table public.registrations add constraint registrations_kind_check
  check (kind in ('event', 'first_visit', 'training'));

alter table public.registrations add column details jsonb
  check (details is null or (jsonb_typeof(details) = 'object' and pg_column_size(details) <= 2000));

-- A course registration must name its course.
alter table public.registrations add constraint training_needs_course
  check (kind <> 'training' or (event_key like 'training:%' and event_title is not null));
