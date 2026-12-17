-- Security tests for the community platform. Run: npx supabase test db
-- Each block acts as a real Postgres role (anon / authenticated) with a real JWT subject.
begin;
create extension if not exists pgtap with schema extensions;
select plan(58);

-- Start from empty tables so counts don't depend on local dev data. Rolled back at the end.
delete from public.prayer_praying; delete from public.prayer_requests; delete from public.registrations;
delete from public.study_data; delete from public.audit_log;
update public.profiles set role = 'member' where role <> 'member';

-- ── fixtures: four users ──────────────────────────────────────────────
insert into auth.users (id, email, aud, role) values
  ('00000000-0000-0000-0000-00000000000a', 'admin@test.local', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-00000000000b', 'mod@test.local', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-00000000000c', 'amaka@test.local', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-00000000000d', 'tunde@test.local', 'authenticated', 'authenticated');
select is((select count(*)::int from public.profiles where id::text like '00000000-0000-0000-0000-00000000000%'), 4, 'a profile is created for every new user');
update public.profiles set role = 'admin' where id = '00000000-0000-0000-0000-00000000000a';
update public.profiles set role = 'moderator' where id = '00000000-0000-0000-0000-00000000000b';

create function pg_temp.act_as(uid text) returns void language plpgsql as $$
begin
  if uid is null then
    perform set_config('role', 'anon', true);
    perform set_config('request.jwt.claims', '{"role":"anon"}', true);
  else
    perform set_config('role', 'authenticated', true);
    perform set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  end if;
end $$;
grant execute on function pg_temp.act_as(text) to anon, authenticated;

-- ── anonymous visitor submits prayer ──────────────────────────────────
reset role; select pg_temp.act_as(null);
select lives_ok($$ insert into public.prayer_requests (body, visibility, consent_publish, status, praying_count, delete_after)
  values ('Please pray for my mother''s surgery', 'private', false, 'approved', 999, now() + interval '50 years') $$,
  'a visitor can submit a private prayer request');
select lives_ok($$ insert into public.prayer_requests (body, display_name, visibility, consent_publish, wants_followup, contact)
  values ('Pray for my exams this week', 'Kemi', 'wall', true, true, '0803 000 0000') $$,
  'a visitor can submit a wall request with consent and follow-up');
select throws_ok($$ insert into public.prayer_requests (body, visibility, consent_publish) values ('No consent given', 'wall', false) $$,
  '23514', null, 'a wall post without explicit consent is rejected');
select is((select count(*)::int from public.prayer_requests), 0, 'a visitor cannot read any prayer requests back');
select is((select count(*)::int from public.prayer_wall), 0, 'nothing is on the public wall before moderation');

reset role;
select is((select status from public.prayer_requests where body like 'Please pray for my mother%'), 'pending', 'status is forced to pending, whatever the browser sends');
select is((select praying_count from public.prayer_requests where body like 'Please pray for my mother%'), 0, 'counter is forced to zero');
select ok((select delete_after < now() + interval '91 days' from public.prayer_requests where body like 'Please pray for my mother%'), 'retention date is forced to 90 days');

-- ── a member cannot moderate; a moderator can ─────────────────────────
reset role; select pg_temp.act_as('00000000-0000-0000-0000-00000000000c');
update public.prayer_requests set status = 'approved' where body like 'Pray for my exams%';
select is((select count(*)::int from public.prayer_requests), 0, 'a member cannot see other people''s requests');
reset role;
select is((select status from public.prayer_requests where body like 'Pray for my exams%'), 'pending', 'a member''s attempt to approve changes nothing');

reset role; select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select is((select count(*)::int from public.prayer_requests), 2, 'a moderator sees the whole queue');
select lives_ok($$ update public.prayer_requests set status = 'approved' where body like 'Pray for my exams%' $$, 'a moderator can approve');
select throws_ok($$ update public.prayer_requests set body = 'edited' where body like 'Pray for my exams%' $$, '42501', null, 'a moderator cannot rewrite someone''s words');

reset role; select pg_temp.act_as(null);
select is((select count(*)::int from public.prayer_wall), 1, 'the approved, consented post appears on the public wall');
select is((select display_name from public.prayer_wall limit 1), 'Kemi', 'the wall shows the chosen display name');
select throws_ok($$ select contact from public.prayer_wall $$, '42703', null, 'the public wall has no contact column at all');

-- ── "I'm praying" ─────────────────────────────────────────────────────
select is(public.pray_for((select id from public.prayer_wall limit 1), 'device-aaaa-1111'), 1, 'praying increments the count');
select is(public.pray_for((select id from public.prayer_wall limit 1), 'device-aaaa-1111'), 1, 'the same device cannot count twice');
select is(public.pray_for((select id from public.prayer_wall limit 1), 'device-bbbb-2222'), 2, 'another device counts');
reset role;
select throws_ok(format($$ select public.pray_for(%L, 'device-cccc-3333') $$, (select id from public.prayer_requests where visibility = 'private' limit 1)),
  'P0002', null, 'private requests cannot be prayed-for (or discovered) through the API');

-- ── audit log ─────────────────────────────────────────────────────────
reset role; select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select is((select count(*)::int from public.audit_log), 0, 'a moderator cannot read the audit log');
reset role; select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select is((select count(*)::int from public.audit_log where action = 'prayer_approved'), 1, 'approval was audited and an admin can read it');
select is((select actor::text from public.audit_log where action = 'prayer_approved'), '00000000-0000-0000-0000-00000000000b', 'the audit records who approved');

-- ── registrations ─────────────────────────────────────────────────────
reset role; select pg_temp.act_as(null);
select lives_ok($$ insert into public.registrations (kind, event_key, event_title, full_name, email, party_size, consent, status)
  values ('event', '2026-12-20-christmas-carol', 'Christmas Carol', 'Bisi A.', 'bisi@example.com', 3, true, 'contacted') $$, 'a visitor can register for an event');
select throws_ok($$ insert into public.registrations (kind, full_name, email, consent) values ('first_visit', 'No Consent', 'n@example.com', false) $$,
  '23514', null, 'registration without consent is rejected');
select throws_ok($$ insert into public.registrations (kind, full_name, consent) values ('first_visit', 'No Contact', true) $$,
  '23514', null, 'registration needs an email or phone');
select is((select count(*)::int from public.registrations), 0, 'a visitor cannot read registrations');
select lives_ok($$ insert into public.registrations (kind, event_key, event_title, full_name, phone, details, consent)
  values ('training', 'training:graphic-design', 'Graphic Design', 'Tobi K.', '0803 333 4444', '{"time":"saturday","experience":"some","laptop":"yes"}', true) $$, 'a visitor can register for a training course');
select throws_ok($$ insert into public.registrations (kind, full_name, phone, consent) values ('training', 'No Course', '0803 555 6666', true) $$,
  '23514', null, 'a training registration must name its course');
select throws_ok($$ insert into public.registrations (kind, event_key, event_title, full_name, phone, details, consent)
  values ('training', 'training:x', 'X', 'Bad Details', '0803 777 8888', '["not","an","object"]', true) $$,
  '23514', null, 'training details must be an object');
reset role; select pg_temp.act_as('00000000-0000-0000-0000-00000000000c');
select lives_ok($$ insert into public.registrations (kind, full_name, phone, consent) values ('first_visit', 'Amaka O.', '0803 111 2222', true) $$, 'a member can register a first visit');
select is((select count(*)::int from public.registrations), 1, 'a member sees only their own registration');
reset role; select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select is((select count(*)::int from public.registrations), 3, 'staff see all registrations');
select is((select status from public.registrations where full_name = 'Bisi A.'), 'new', 'registration status is forced to new');
select throws_ok($$ update public.registrations set full_name = 'changed' $$, '42501', null, 'staff can change status only, not personal details');

-- ── member study sync ────────────────────────────────────────────────
reset role; select pg_temp.act_as('00000000-0000-0000-0000-00000000000c');
select lives_ok($$ insert into public.study_data (data) values ('{"highlights":{"JHN.3.16":"gold"}}') $$, 'a member can save their study data');
reset role; select pg_temp.act_as('00000000-0000-0000-0000-00000000000d');
select is((select count(*)::int from public.study_data), 0, 'another member cannot see it');
select throws_ok($$ insert into public.study_data (user_id, data) values ('00000000-0000-0000-0000-00000000000c', '{}') $$, '42501', null, 'nobody can write into another member''s study data');

-- ── roles ─────────────────────────────────────────────────────────────
select throws_ok($$ update public.profiles set role = 'admin' where id = auth.uid() $$, '42501', null, 'a member cannot promote themselves');
select throws_ok($$ select public.set_role('00000000-0000-0000-0000-00000000000d', 'admin') $$, '42501', null, 'only admins can change roles');
reset role; select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select lives_ok($$ select public.set_role('00000000-0000-0000-0000-00000000000d', 'moderator') $$, 'an admin can appoint a moderator');
select throws_ok($$ select public.set_role('00000000-0000-0000-0000-00000000000a', 'member') $$, '42501', null, 'the last admin cannot demote themselves');

-- ── rights & retention ───────────────────────────────────────────────
reset role; select pg_temp.act_as('00000000-0000-0000-0000-00000000000c');
select lives_ok($$ select public.delete_my_account() $$, 'a member can delete their own account');
reset role;
select is((select count(*)::int from public.study_data where user_id = '00000000-0000-0000-0000-00000000000c')
        + (select count(*)::int from public.registrations where full_name = 'Amaka O.'), 0, 'their study data and registrations are gone');

-- ── website content (events, courses, settings) ──────────────────────
reset role;
select set_config('request.jwt.claims', '', true);
insert into public.events (id, start_date, title, published) values
  ('00000000-0000-0000-0000-0000000000e1', '2027-02-01', 'Published Event', true),
  ('00000000-0000-0000-0000-0000000000e2', '2027-02-02', 'Draft Event', false);
delete from public.audit_log;
select pg_temp.act_as(null);
select is((select count(*)::int from public.events where id in ('00000000-0000-0000-0000-0000000000e1', '00000000-0000-0000-0000-0000000000e2')), 1, 'visitors see published events only');
select ok((select count(*) from public.courses) > 0 and (select count(*) from public.site_content) = 2, 'visitors can read courses and site settings');
select throws_ok($$ insert into public.events (start_date, title) values ('2027-03-01', 'Sneaky') $$, '42501', null, 'a visitor cannot add an event');
reset role; select pg_temp.act_as('00000000-0000-0000-0000-00000000000c');
select throws_ok($$ insert into public.courses (id, name) values ('hacking', 'Hacking') $$, '42501', null, 'a member cannot add a course');
update public.events set title = 'Defaced' where id = '00000000-0000-0000-0000-0000000000e1';
select is((select title from public.events where id = '00000000-0000-0000-0000-0000000000e1'), 'Published Event', 'a member cannot edit an event');
update public.site_content set value = '{"name":"Defaced"}' where key = 'training';
reset role;
select isnt((select value ->> 'name' from public.site_content where key = 'training'), 'Defaced', 'a member cannot edit site settings');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select is((select count(*)::int from public.events where id = '00000000-0000-0000-0000-0000000000e2'), 1, 'staff see draft events');
select lives_ok($$ insert into public.events (start_date, end_date, title, time_text, seasons, rsvp) values ('2027-03-05', '2027-03-07', 'Youth Camp', '9:00 AM', array['easter'], true) $$, 'a moderator can add an event');
select lives_ok($$ update public.courses set fee = '₦20,000', open = false where id = 'graphic-design' $$, 'a moderator can edit a course');
select lives_ok($$ update public.site_content set value = value || '{"venue":"Church annex"}' where key = 'training' $$, 'a moderator can edit the training centre details');
select throws_ok($$ insert into public.events (start_date, end_date, title) values ('2027-03-05', '2027-03-01', 'Backwards') $$, '23514', null, 'an event cannot end before it starts');
select throws_ok($$ insert into public.courses (id, name) values ('Bad Id!', 'Bad') $$, '23514', null, 'course ids are lowercase words joined by hyphens');
reset role; select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select is((select count(*)::int from public.audit_log where action like 'content_%' and actor = '00000000-0000-0000-0000-00000000000b'), 3, 'each content change is audited with who made it');

select * from finish();
rollback;
