-- Website content that staff edit from the dashboard (Staff → Website):
--   events        the programme: dated events, shown on /events, the homepage and in search
--   courses       tech training centre courses, shown on /training and in its form
--   site_content  small settings: the programme's month and theme, the training centre's details
--                 and the choices its form offers
-- Anyone may read what is published; only staff (moderators and admins) may change it, and every
-- change is written to the audit log. Seeded below with the content the site showed before.

-- ───────────────────────────── shared triggers ─────────────────────────────
create function public.content_stamp() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  new.updated_by := auth.uid();
  return new;
end $$;

create function public.content_audit() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  row_id text := case when tg_op = 'DELETE' then (to_jsonb(old) ->> tg_argv[0]) else (to_jsonb(new) ->> tg_argv[0]) end;
  label text := case when tg_op = 'DELETE' then coalesce(to_jsonb(old) ->> 'title', to_jsonb(old) ->> 'name') else coalesce(to_jsonb(new) ->> 'title', to_jsonb(new) ->> 'name') end;
begin
  perform public.audit('content_' || lower(tg_op), tg_table_name, row_id, jsonb_build_object('label', label));
  return null;
end $$;

-- ───────────────────────────── events ─────────────────────────────
create table public.events (
  id uuid primary key default gen_random_uuid(),
  start_date date not null,
  end_date date check (end_date is null or end_date >= start_date),
  title text not null check (char_length(title) between 2 and 120),
  detail text check (char_length(detail) <= 600),
  time_text text check (char_length(time_text) <= 80),
  place text check (char_length(place) <= 120),
  seasons text[] not null default '{}',
  rsvp boolean not null default false,
  published boolean not null default true,
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users (id) on delete set null
);
create index on public.events (start_date);
create trigger events_stamp before insert or update on public.events for each row execute function public.content_stamp();
create trigger events_audit after insert or update or delete on public.events for each row execute function public.content_audit('id');

alter table public.events enable row level security;
create policy "published events are public" on public.events for select to anon, authenticated using (published or public.is_staff());
create policy "staff manage events" on public.events for all to authenticated using (public.is_staff()) with check (public.is_staff());

-- ───────────────────────────── courses ─────────────────────────────
create table public.courses (
  id text primary key check (id ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(id) <= 60),
  name text not null check (char_length(name) between 2 and 80),
  summary text check (char_length(summary) <= 300),
  duration text check (char_length(duration) <= 60),
  fee text check (char_length(fee) <= 60),
  covers text[] not null default '{}' check (cardinality(covers) <= 20),
  sort integer not null default 0,
  open boolean not null default true,       -- taking registrations
  published boolean not null default true,  -- shown on the site
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users (id) on delete set null
);
create trigger courses_stamp before insert or update on public.courses for each row execute function public.content_stamp();
create trigger courses_audit after insert or update or delete on public.courses for each row execute function public.content_audit('id');

alter table public.courses enable row level security;
create policy "published courses are public" on public.courses for select to anon, authenticated using (published or public.is_staff());
create policy "staff manage courses" on public.courses for all to authenticated using (public.is_staff()) with check (public.is_staff());

-- ───────────────────────────── site_content ─────────────────────────────
create table public.site_content (
  key text primary key check (key in ('programme', 'training')),
  value jsonb not null check (jsonb_typeof(value) = 'object' and pg_column_size(value) <= 20000),
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users (id) on delete set null
);
create trigger site_content_stamp before insert or update on public.site_content for each row execute function public.content_stamp();
create trigger site_content_audit after insert or update or delete on public.site_content for each row execute function public.content_audit('key');

alter table public.site_content enable row level security;
create policy "site content is public" on public.site_content for select to anon, authenticated using (true);
create policy "staff manage site content" on public.site_content for all to authenticated using (public.is_staff()) with check (public.is_staff());

-- Training registrations now store the visitor's answers as the words they chose, so later edits
-- to the form's choices never change what an old registration says.

-- ───────────────────────────── starting content ─────────────────────────────
-- (not audited: this is the site's existing content, not a staff edit)
alter table public.events disable trigger events_audit;
alter table public.courses disable trigger courses_audit;
alter table public.site_content disable trigger site_content_audit;

insert into public.events (start_date, end_date, title, detail, time_text, place, seasons, rsvp) values
  ('2026-12-01', '2026-12-03', 'Let My Gate Be Opened', 'Theme: Divine Encounter for Complete Joy (Luke 2:10).', '5:30 PM daily', null, '{}', false),
  ('2026-12-05', null, 'Sunday School Preparatory Class', 'Also on 19 December.', '10:00 AM', null, '{}', false),
  ('2026-12-06', null, 'Communion Service', null, '7:45 AM', null, '{}', false),
  ('2026-12-08', null, 'Church Council Meeting', null, '5:30 PM', 'Church Auditorium', '{}', false),
  ('2026-12-13', null, 'Single & Useful', 'Topic to be announced.', '12:00 Noon', 'Church Auditorium', '{}', false),
  ('2026-12-13', '2026-12-19', 'Unveil 2027', 'Theme: In Jesus'' Name (Acts 3:16).', '5:30 PM (Mon–Fri) · 12:00 Noon (Sat)', null, '{}', false),
  ('2026-12-13', null, 'Home Fellowship', 'Also on 27 December.', '5:30 PM', 'Designated centres', '{}', false),
  ('2026-12-19', null, 'Sunday School Preparatory Class', 'Second session this month.', '10:00 AM', null, '{}', false),
  ('2026-12-20', null, 'Christmas Carol', 'Theme: Emmanuel (Matthew 1:23).', '5:00 PM', null, array['christmas'], true),
  ('2026-12-25', null, 'Christmas Service', null, '8:30 AM', null, array['christmas'], true),
  ('2026-12-27', null, 'Home Fellowship', 'Second meeting this month.', '5:30 PM', 'Designated centres', '{}', false),
  ('2026-12-31', null, 'Crossover Service', null, '9:00 PM', null, array['christmas', 'newyear'], true),
  ('2027-01-04', '2027-01-24', 'Peniel', '21 days of fasting and prayer to begin the new year.', 'As scheduled', null, array['newyear'], false);

insert into public.courses (id, name, summary, duration, fee, covers, sort) values
  ('graphic-design', 'Graphic Design', 'Learn to design flyers, posters, logos and social media graphics.', null, null, '{}', 1),
  ('microsoft-office', 'Microsoft Office', 'Get confident with Word, Excel and PowerPoint for school, work and business.', null, null, '{}', 2);

insert into public.site_content (key, value) values
  ('programme', '{"label":"December 2026","theme":"Divine Encounter for Complete Joy","themeRef":"Luke 2:10","themeNote":"Welcome to the last month of the year. May we experience divine encounters that turn every sorrow into joy, every expectation into testimony, and every challenge into a celebration of God''s faithfulness."}'::jsonb),
  ('training', '{"name":"Tech Training Centre","venue":null,"enquiries":null,"open":true,"classTimes":["Weekday mornings","Weekday evenings","Saturdays"],"experience":["New to computers","I use one sometimes","Confident with computers"],"laptop":["Yes, I''ll bring my own laptop","No, I don''t have one","Not sure yet"]}'::jsonb);

alter table public.events enable trigger events_audit;
alter table public.courses enable trigger courses_audit;
alter table public.site_content enable trigger site_content_audit;
