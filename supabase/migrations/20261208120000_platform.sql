-- New Birth Baptist Church Ikorodu: community platform schema
-- Prayer wall, registrations, member study sync, staff roles, audit log, retention.
--
-- Security model (Row-Level Security on every table):
--   * Visitors (anon) may SUBMIT prayer requests and registrations, never read them back.
--   * The public sees ONLY approved, explicitly-consented wall posts, through a view that
--     exposes no contact details.
--   * Moderators/admins ("staff") see and act on queues. Admins manage roles.
--   * Members see only their own data. Server-side triggers force defaults so a browser
--     can't fake status, counters, ownership or retention.
-- Prayer requests are sensitive personal data under Nigeria's Data Protection Act 2023
-- (religious belief, often health): explicit consent to publish, minimal fields,
-- automatic deletion, auditable moderation.

-- ───────────────────────────── roles & profiles ─────────────────────────────
create type public.app_role as enum ('member', 'moderator', 'admin');

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text check (char_length(display_name) <= 80),
  role public.app_role not null default 'member',
  created_at timestamptz not null default now()
);

create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id) values (new.id);
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

create function public.is_staff() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role in ('moderator', 'admin'));
$$;
create function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

alter table public.profiles enable row level security;
create policy "read own profile, staff read all" on public.profiles
  for select to authenticated using (id = auth.uid() or public.is_staff());
create policy "update own profile" on public.profiles
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
-- Members may change only their display name; role changes go through set_role().
revoke update on public.profiles from authenticated, anon;
grant update (display_name) on public.profiles to authenticated;

-- ───────────────────────────── audit log ─────────────────────────────
create table public.audit_log (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  actor uuid default auth.uid(),
  action text not null,
  target_table text,
  target_id text,
  detail jsonb
);
alter table public.audit_log enable row level security;
create policy "admins read audit log" on public.audit_log for select to authenticated using (public.is_admin());
-- No insert/update/delete policies: rows are written only by security-definer functions below.

create function public.audit(action text, target_table text, target_id text, detail jsonb default null) returns void
language sql security definer set search_path = '' as $$
  insert into public.audit_log (action, target_table, target_id, detail) values (action, target_table, target_id, detail);
$$;
revoke execute on function public.audit(text, text, text, jsonb) from public, anon, authenticated;

create function public.set_role(target uuid, new_role public.app_role) returns void
language plpgsql security definer set search_path = '' as $$
declare old_role public.app_role;
begin
  if not public.is_admin() then raise exception 'Only admins can change roles' using errcode = '42501'; end if;
  if target = auth.uid() and new_role <> 'admin' and (select count(*) from public.profiles where role = 'admin') = 1 then
    raise exception 'You are the last admin; appoint another admin first' using errcode = '42501';
  end if;
  select role into old_role from public.profiles where id = target;
  update public.profiles set role = new_role where id = target;
  perform public.audit('role_changed', 'profiles', target::text, jsonb_build_object('from', old_role, 'to', new_role));
end $$;
grant execute on function public.set_role(uuid, public.app_role) to authenticated;

-- ───────────────────────────── prayer requests ─────────────────────────────
create table public.prayer_requests (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  body text not null check (char_length(body) between 3 and 2000),
  display_name text check (char_length(display_name) <= 40),
  visibility text not null default 'private' check (visibility in ('private', 'wall')),
  consent_publish boolean not null default false,
  wants_followup boolean not null default false,
  contact text check (char_length(contact) <= 200),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected', 'answered', 'archived')),
  praying_count integer not null default 0,
  user_id uuid references auth.users (id) on delete set null,
  reviewed_by uuid references auth.users (id) on delete set null,
  reviewed_at timestamptz,
  delete_after timestamptz not null default now() + interval '90 days',
  constraint wall_needs_consent check (visibility = 'private' or consent_publish),
  constraint followup_needs_contact check (not wants_followup or contact is not null)
);
create index on public.prayer_requests (status, visibility, created_at desc);

-- Force server-side values on insert, whatever the browser sends.
create function public.prayer_before_insert() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.status := 'pending';
  new.praying_count := 0;
  new.reviewed_by := null;
  new.reviewed_at := null;
  new.created_at := now();
  new.delete_after := now() + interval '90 days';
  new.user_id := auth.uid();
  if not new.wants_followup then new.contact := null; end if;
  return new;
end $$;
create trigger prayer_before_insert before insert on public.prayer_requests
  for each row execute function public.prayer_before_insert();

-- Staff may only change moderation fields; record who and when; audit it.
create function public.prayer_before_update() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.body <> old.body or new.visibility <> old.visibility or new.consent_publish <> old.consent_publish
     or coalesce(new.contact, '') <> coalesce(old.contact, '') or new.user_id is distinct from old.user_id
     or new.created_at <> old.created_at then
    raise exception 'Only moderation fields can be changed' using errcode = '42501';
  end if;
  if new.status <> old.status then
    new.reviewed_by := auth.uid();
    new.reviewed_at := now();
    perform public.audit('prayer_' || new.status, 'prayer_requests', old.id::text, jsonb_build_object('from', old.status));
  end if;
  return new;
end $$;
create trigger prayer_before_update before update on public.prayer_requests
  for each row execute function public.prayer_before_update();

create function public.prayer_after_delete() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is not null then perform public.audit('prayer_deleted', 'prayer_requests', old.id::text, null); end if;
  return old;
end $$;
create trigger prayer_after_delete after delete on public.prayer_requests
  for each row execute function public.prayer_after_delete();

alter table public.prayer_requests enable row level security;
create policy "anyone may submit" on public.prayer_requests
  for insert to anon, authenticated with check (true); -- values are forced by the trigger
create policy "staff read all, members read their own" on public.prayer_requests
  for select to authenticated using (public.is_staff() or user_id = auth.uid());
create policy "staff moderate" on public.prayer_requests
  for update to authenticated using (public.is_staff()) with check (public.is_staff());
create policy "staff or author delete" on public.prayer_requests
  for delete to authenticated using (public.is_staff() or user_id = auth.uid());

-- The only public window onto prayer requests: approved, consented wall posts, no contact details.
create view public.prayer_wall with (security_barrier) as
  select id, created_at, body, display_name, praying_count
  from public.prayer_requests
  where visibility = 'wall' and consent_publish and status = 'approved';
grant select on public.prayer_wall to anon, authenticated;

-- "I'm praying": once per device per request, only for public wall posts.
create table public.prayer_praying (
  request_id uuid not null references public.prayer_requests (id) on delete cascade,
  client_id text not null check (char_length(client_id) between 8 and 64),
  created_at timestamptz not null default now(),
  primary key (request_id, client_id)
);
alter table public.prayer_praying enable row level security; -- no policies: only pray_for() writes

create function public.pray_for(request uuid, client text) returns integer
language plpgsql security definer set search_path = '' as $$
declare n integer;
begin
  if not exists (select 1 from public.prayer_requests where id = request and visibility = 'wall' and consent_publish and status = 'approved') then
    raise exception 'Not found' using errcode = 'P0002';
  end if;
  insert into public.prayer_praying (request_id, client_id) values (request, client) on conflict do nothing;
  if found then
    update public.prayer_requests set praying_count = praying_count + 1 where id = request returning praying_count into n;
  else
    select praying_count into n from public.prayer_requests where id = request;
  end if;
  return n;
end $$;
grant execute on function public.pray_for(uuid, text) to anon, authenticated;

-- ───────────────────────────── registrations ─────────────────────────────
create table public.registrations (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  kind text not null check (kind in ('event', 'first_visit')),
  event_key text check (char_length(event_key) <= 120),
  event_title text check (char_length(event_title) <= 160),
  event_date date,
  full_name text not null check (char_length(full_name) between 2 and 120),
  email text check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' and char_length(email) <= 200),
  phone text check (char_length(phone) <= 40),
  party_size integer not null default 1 check (party_size between 1 and 20),
  notes text check (char_length(notes) <= 1000),
  consent boolean not null check (consent),
  status text not null default 'new' check (status in ('new', 'contacted', 'cancelled')),
  user_id uuid references auth.users (id) on delete set null,
  delete_after timestamptz not null default now() + interval '180 days',
  constraint contact_needed check (email is not null or phone is not null),
  constraint event_needs_key check (kind = 'first_visit' or event_key is not null)
);
create index on public.registrations (kind, event_key, created_at desc);

create function public.registration_before_insert() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.status := 'new';
  new.created_at := now();
  new.delete_after := now() + interval '180 days';
  new.user_id := auth.uid();
  return new;
end $$;
create trigger registration_before_insert before insert on public.registrations
  for each row execute function public.registration_before_insert();

create function public.registration_after_update() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.status <> old.status then
    perform public.audit('registration_' || new.status, 'registrations', old.id::text, jsonb_build_object('from', old.status));
  end if;
  return new;
end $$;
create trigger registration_after_update after update on public.registrations
  for each row execute function public.registration_after_update();

alter table public.registrations enable row level security;
create policy "anyone may register" on public.registrations for insert to anon, authenticated with check (true);
create policy "staff read all, members read their own" on public.registrations
  for select to authenticated using (public.is_staff() or user_id = auth.uid());
create policy "staff update status" on public.registrations
  for update to authenticated using (public.is_staff()) with check (public.is_staff());
create policy "staff or registrant delete" on public.registrations
  for delete to authenticated using (public.is_staff() or user_id = auth.uid());
-- Staff may change status only (column privilege).
revoke update on public.registrations from authenticated, anon;
grant update (status) on public.registrations to authenticated;

-- ───────────────────────────── member study sync ─────────────────────────────
create table public.study_data (
  user_id uuid primary key references auth.users (id) on delete cascade default auth.uid(),
  data jsonb not null,
  updated_at timestamptz not null default now(),
  constraint study_size check (pg_column_size(data) < 1048576)
);
alter table public.study_data enable row level security;
create policy "own study data only" on public.study_data
  for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ───────────────────────────── rights & retention ─────────────────────────────
-- A member can delete their account and everything tied to it.
create function public.delete_my_account() returns void
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'Not signed in' using errcode = '42501'; end if;
  delete from public.prayer_requests where user_id = me;
  delete from public.registrations where user_id = me;
  delete from auth.users where id = me; -- cascades to profiles and study_data
end $$;
grant execute on function public.delete_my_account() to authenticated;

-- Remove expired prayer requests and registrations (scheduled nightly below).
create function public.purge_expired() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare p integer; r integer;
begin
  delete from public.prayer_requests where delete_after < now();
  get diagnostics p = row_count;
  delete from public.registrations where delete_after < now();
  get diagnostics r = row_count;
  if p + r > 0 then perform public.audit('retention_purge', null, null, jsonb_build_object('prayer_requests', p, 'registrations', r)); end if;
  return jsonb_build_object('prayer_requests', p, 'registrations', r);
end $$;
revoke execute on function public.purge_expired() from public, anon, authenticated;

-- Staff overview counts for the dashboard.
create function public.staff_counts() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_staff() then raise exception 'Staff only' using errcode = '42501'; end if;
  return jsonb_build_object(
    'pending_wall', (select count(*) from public.prayer_requests where status = 'pending' and visibility = 'wall'),
    'private_new', (select count(*) from public.prayer_requests where status = 'pending' and visibility = 'private'),
    'followups', (select count(*) from public.prayer_requests where wants_followup and status = 'pending'),
    'registrations_new', (select count(*) from public.registrations where status = 'new')
  );
end $$;
grant execute on function public.staff_counts() to authenticated;

-- Admin team directory: emails live in auth.users, which no browser role can read directly.
create function public.team_directory() returns table (id uuid, email text, display_name text, role public.app_role, created_at timestamptz)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'Admins only' using errcode = '42501'; end if;
  return query
    select p.id, u.email::text, p.display_name, p.role, p.created_at
    from public.profiles p join auth.users u on u.id = p.id
    order by (p.role = 'member'), p.created_at;
end $$;
grant execute on function public.team_directory() to authenticated;
