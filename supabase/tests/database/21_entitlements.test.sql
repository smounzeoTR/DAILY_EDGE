-- Lot 11a: entitlement() in every status, trial at onboarding, founders offer, content levels,
-- habit and program limits, no right (none) and the move to Standard.
begin;
create extension if not exists pgtap with schema extensions;

select plan(48);

-- u1..u9: one account per case (the sign-up trigger creates profile and subscription)
insert into auth.users (id, email, raw_user_meta_data)
select ('00000000-0000-0000-0000-0000000021a' || n)::uuid, 'e' || n || '@example.test',
       '{"timezone":"Europe/Paris"}'::jsonb
from generate_series(1, 9) n;
create temp table u as
select n, ('00000000-0000-0000-0000-0000000021a' || n)::uuid as id from generate_series(1, 9) n;
grant select on u to authenticated, anon;

create function pg_temp.as_user(p_n integer) returns void language sql as $$
  select set_config('request.jwt.claims',
    json_build_object('sub', (select id from u where n = p_n), 'role', 'authenticated')::text, true);
$$;
create function pg_temp.as_server() returns void language sql as $$
  select set_config('request.jwt.claims', '{"role":"service_role"}', true);
$$;
create function pg_temp.right_of(p_n integer) returns text language sql as $$
  select public.entitlement((select id from u where n = p_n));
$$;
create function pg_temp.sub(p_n integer, p_plan text, p_status text, p_trial interval, p_end interval)
returns void language sql as $$
  update public.subscriptions
  set plan = p_plan::public.subscription_plan, status = p_status,
      trial_ends_at = now() + p_trial, current_period_end = now() + p_end
  where user_id = (select id from u where n = p_n);
$$;

-- ---- entitlement() ----------------------------------------------------------------------
select pg_temp.as_server();
select is(pg_temp.right_of(1), 'none', 'new account: no right before the onboarding');
update public.profiles set onboarded_at = now(), program_id = 'PR1'
where user_id in (select id from u);
select is((select status || ' ' || plan from public.subscriptions where user_id = (select id from u where n = 1)),
  'trialing premium', 'the onboarding starts a premium trial');
select ok((select trial_ends_at between now() + interval '13 days 23 hours' and now() + interval '14 days 1 hour'
           from public.subscriptions where user_id = (select id from u where n = 1)), 'trial of 14 days');
select is(pg_temp.right_of(1), 'premium', 'trial in progress: premium');
select pg_temp.sub(1, 'premium', 'trialing', '-1 second', null);
select is(pg_temp.right_of(1), 'none', 'trial over without subscription: none');
select pg_temp.sub(1, 'standard', 'active', null, '1 month');
select is(pg_temp.right_of(1), 'standard', 'active standard');
select pg_temp.sub(1, 'premium', 'grace', null, '3 days');
select is(pg_temp.right_of(1), 'premium', 'billing grace: still premium');
select pg_temp.sub(1, 'premium', 'canceled', null, '10 days');
select is(pg_temp.right_of(1), 'premium', 'canceled: premium until the end of the period');
select pg_temp.sub(1, 'premium', 'canceled', null, '-1 day');
select is(pg_temp.right_of(1), 'none', 'canceled and period over: none');
select pg_temp.sub(1, 'premium', 'expired', null, '1 year');
select is(pg_temp.right_of(1), 'none', 'expired: none');
update public.subscriptions set plan = 'premium', status = 'active', current_period_end = null,
  store_product_id = 'de_premium_lifetime', provider = 'revenuecat'
where user_id = (select id from u where n = 1);
select is(pg_temp.right_of(1), 'premium', 'lifetime purchase: premium without end');
select is(public.is_premium((select id from u where n = 1)), true, 'is_premium stays an alias');
-- Beta testers: premium until the date of app_settings, then their own subscription
select pg_temp.sub(2, 'standard', 'expired', null, null);
update public.profiles set beta_tester = true where user_id = (select id from u where n = 2);
select is(pg_temp.right_of(2), 'premium', 'beta tester before the beta date: premium');
update public.app_settings set value = to_jsonb((now() - interval '1 day')::text) where key = 'beta_premium_until';
select is(pg_temp.right_of(2), 'none', 'beta date passed, no subscription: none');
update public.app_settings set value = '"2027-01-31T23:59:59+01:00"' where key = 'beta_premium_until';
-- Nobody reads another account's right
select pg_temp.as_user(3);
set local role authenticated;
select is(pg_temp.right_of(1), 'none', 'another account: none');
select is(pg_temp.right_of(3), 'premium', 'own account: its right');
reset role;

-- ---- Content levels (RLS) ---------------------------------------------------------------
select pg_temp.as_server();
update public.exercises set tier = 'premium' where id = 'E287';
select pg_temp.sub(4, 'standard', 'active', null, '1 month');
select pg_temp.as_user(4);
set local role authenticated;
select is((select count(*)::int from public.exercises where id = 'E287'), 0, 'standard: premium exercise hidden');
select is((select count(*)::int from public.exercises where id = 'E002'), 1, 'standard: standard exercise readable');
select is((public.premium_content_counts() ->> 'exercises')::int, 1, 'standard sees how many premium contents exist');
reset role;
select pg_temp.as_user(3);
set local role authenticated;
select is((select count(*)::int from public.exercises where id = 'E287'), 1, 'premium: premium exercise readable');
reset role;
set local role anon;
select is((select count(*)::int from public.exercises where id = 'E287'), 0, 'anonymous: premium exercise hidden');
reset role;

-- ---- Habits: 3 in Standard, 6 in Premium ----------------------------------------------
select pg_temp.as_user(4);
set local role authenticated;
select lives_ok($$ insert into public.user_habits (user_id, title)
  select (select id from u where n = 4), 'H' || i from generate_series(1, 3) i $$, 'standard: 3 habits');
select throws_ok($$ insert into public.user_habits (user_id, title) values ((select id from u where n = 4), 'H4') $$,
  '22023', 'too_many_habits', 'standard: no 4th active habit');
reset role;
select pg_temp.as_user(3);
set local role authenticated;
select lives_ok($$ insert into public.user_habits (user_id, title)
  select (select id from u where n = 3), 'H' || i from generate_series(1, 6) i $$, 'premium: 6 habits');
select throws_ok($$ insert into public.user_habits (user_id, title) values ((select id from u where n = 3), 'H7') $$,
  '22023', 'too_many_habits', 'premium: no 7th');
reset role;
select pg_temp.as_server();
update public.habit_templates set tier = 'premium' where id = 'H42';
update public.user_habits set active = false where user_id = (select id from u where n = 4) and title = 'H3';
select pg_temp.as_user(4);
set local role authenticated;
select throws_ok($$ insert into public.user_habits (user_id, template_id, title) values ((select id from u where n = 4), 'H42', null) $$,
  '42501', 'premium_required', 'standard: premium habit template refused');
-- Habit notebook: written with Premium, readable always
select throws_ok($$ select public.save_note('habit',
    (select id::text from public.user_habits where user_id = (select id from u where n = 4) limit 1), 'x') $$,
  '42501', 'premium_required', 'standard: habit notebook not writable');
select lives_ok($$ select public.save_note('exercise', 'E002', 'Carnet ouvert') $$,
  'standard: exercise notebook writable');

-- ---- Program change: Premium only -----------------------------------------------------
select throws_ok($$ select public.change_program('PR2') $$, '42501', 'premium_required',
  'standard: no program change');
reset role;
select pg_temp.as_user(3);
set local role authenticated;
select lives_ok($$ select public.change_program('PR2') $$, 'premium: program change');
reset role;

-- ---- No right: blocked writes, readable notebook, consents and export still possible ----
select pg_temp.as_server();
insert into public.notes (user_id, entity_type, entity_id, body)
values ((select id from u where n = 5), 'principle', 'P001', 'Ma note');
select pg_temp.sub(5, 'premium', 'trialing', '-1 minute', null);
select pg_temp.as_user(5);
set local role authenticated;
select throws_ok($$ select public.upsert_checkin(15::smallint, null, null, null, null) $$, '42501', 'subscription_required',
  'none: check-in refused');
select throws_ok($$ select public.save_note('principle', 'P002', 'x') $$, '42501', 'subscription_required',
  'none: no new note');
select is((select count(*)::int from public.notes), 1, 'none: the notebook stays readable');
select lives_ok($$ update public.profiles set consent_analytics = true where user_id = (select id from u where n = 5) $$,
  'none: consents can still change');
select lives_ok($$ delete from public.notes where entity_id = 'P001' $$, 'none: own notes can be deleted');
select throws_ok($$ select public.choose_kept_habits(array[gen_random_uuid()]) $$, '42501', 'subscription_required',
  'none: no habit choice');
reset role;

-- ---- Move from Premium to Standard ------------------------------------------------------
select pg_temp.as_server();
select pg_temp.sub(6, 'premium', 'active', null, '1 month');
insert into public.user_habits (user_id, title, created_at)
select (select id from u where n = 6), 'K' || i, now() - make_interval(mins => 10 - i) from generate_series(1, 5) i;
select pg_temp.sub(6, 'standard', 'active', null, '1 month');
select is(public.enforce_plan_limits((select id from u where n = 6)), 2, 'standard: the 2 newest habits paused');
select is((select count(*)::int from public.user_habits where user_id = (select id from u where n = 6)), 5,
  'nothing deleted');
select ok((select habit_choice_pending_at is not null from public.profiles where user_id = (select id from u where n = 6)),
  'the app asks which habits to keep');
select pg_temp.as_user(6);
set local role authenticated;
select throws_ok($$ select public.choose_kept_habits(
    (select array_agg(id) from public.user_habits where title in ('K1', 'K2', 'K3', 'K4'))) $$,
  '22023', 'invalid_habits', 'no more than 3 kept');
select lives_ok($$ select public.choose_kept_habits(
    (select array_agg(id) from public.user_habits where title in ('K1', 'K4', 'K5'))) $$,
  'chooses 3 habits, a paused one included');
select is((select string_agg(title, ',' order by title) from public.user_habits where active), 'K1,K4,K5',
  'kept habits active');
select is((select (my_subscription() ->> 'habit_choice_pending')::boolean), false, 'choice done');
reset role;

-- ---- Founders offer ---------------------------------------------------------------------
select pg_temp.as_server();
-- Early access window now for the first 100 ranks, general sale later
update public.app_settings set value = to_jsonb((now() - interval '1 hour')::text) where key = 'founders_early_start';
update public.app_settings set value = to_jsonb((now() + interval '1 hour')::text) where key = 'founders_sale_start';
update public.app_settings set value = to_jsonb((now() + interval '1 day')::text) where key = 'founders_sale_end';
update public.app_settings set value = '2' where key = 'founders_places';
insert into public.waitlist_entries (email, status, referral_code, rank, confirmed_at) values
  ('e7@example.test', 'confirmed', 'AAAAA7', 12, now()),
  ('e8@example.test', 'confirmed', 'AAAAA8', 400, now());
select pg_temp.as_user(7);
set local role authenticated;
select is((select (subscription_offers() -> 'founders' ->> 'available')::boolean), true,
  'waitlist rank 12: early access open');
reset role;
select pg_temp.as_user(8);
set local role authenticated;
select is((select (subscription_offers() -> 'founders' ->> 'available')::boolean), false,
  'waitlist rank 400: not before the general sale');
reset role;
select pg_temp.as_user(9);
set local role authenticated;
select is((select (subscription_offers() -> 'founders' ->> 'eligible')::boolean), false,
  'neither waitlisted nor beta tester: not eligible');
reset role;
select pg_temp.as_server();
update public.subscriptions set status = 'active', store_product_id = 'de_premium_lifetime', current_period_end = null
where user_id = (select id from u where n = 2);
select pg_temp.as_user(7);
set local role authenticated;
select is((select (subscription_offers() -> 'founders' ->> 'remaining')::int), 0,
  'real counter: places left (2 places, lifetime purchases of accounts 1 and 2)');
select is((select (subscription_offers() -> 'founders' ->> 'available')::boolean), false,
  'sold out: offer hidden');
reset role;

select * from finish();
rollback;
