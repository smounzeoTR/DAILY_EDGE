-- Lot 11: Standard progress decided by the server (7 days, no Premium data), and the move from
-- Premium to Standard (program in progress kept with its contents, habits paused, nothing deleted).
begin;
create extension if not exists pgtap with schema extensions;

select plan(14);

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000022a1', 'p1@example.test', '{"timezone":"Europe/Paris"}');
update public.profiles set onboarded_at = now(), program_id = 'PR2', program_day = 12, consent_checkin = true
where user_id = '00000000-0000-0000-0000-0000000022a1';
create temp table d as select (now() at time zone 'Europe/Paris')::date as today;
grant select on d to authenticated;

-- 20 days of plans and check-ins
insert into public.daily_plans (id, user_id, date, mode)
select ('00000000-0000-0000-0000-0000220000' || lpad(i::text, 2, '0'))::uuid,
       '00000000-0000-0000-0000-0000000022a1', (select today from d) - i, 'normal'
from generate_series(0, 19) i;
insert into public.plan_items (plan_id, user_id, exercise_id, status)
select ('00000000-0000-0000-0000-0000220000' || lpad(i::text, 2, '0'))::uuid,
       '00000000-0000-0000-0000-0000000022a1', 'E001', 'done'
from generate_series(0, 19) i;
insert into public.checkins (user_id, date, energy, mood, minutes_tomorrow, reflection)
select '00000000-0000-0000-0000-0000000022a1', (select today from d) - i, 3, 3, 15, 'R' || i
from generate_series(1, 5) i;

create function pg_temp.as_p1() returns void language sql as $$
  select set_config('request.jwt.claims',
    '{"sub":"00000000-0000-0000-0000-0000000022a1","role":"authenticated"}', true);
$$;

-- ---- Premium (trial): 30 days, habit logs, energy, reflections --------------------------
select pg_temp.as_p1();
set local role authenticated;
select is((public.progress_overview((select today from d)) ->> 'window_days')::int, 30, 'Premium: 30 days');
select is(jsonb_array_length(public.progress_overview((select today from d)) -> 'plans'), 20, 'Premium: every plan of 30 days');
select ok(public.progress_overview((select today from d)) -> 'energy' <> 'null'::jsonb, 'Premium: energy');
select is((select count(*)::int from public.my_reflections(0)), 5, 'Premium: reflections');
reset role;

-- ---- Standard: streak and 7 days, no Premium data ----------------------------------------
-- Premium program in progress, with a premium step exercise
update public.programs set tier = 'premium' where id = 'PR2';
update public.exercises set tier = 'premium'
where id in (select main_exercise_id from public.program_steps where program_id = 'PR2' and day_index = 12);
update public.exercises set tier = 'premium' where id = 'E287';
update public.subscriptions set plan = 'standard', status = 'active', current_period_end = now() + interval '1 month'
where user_id = '00000000-0000-0000-0000-0000000022a1';
select pg_temp.as_p1();
set local role authenticated;
select is((public.progress_overview((select today from d)) ->> 'window_days')::int, 7, 'Standard: 7 days');
select is(jsonb_array_length(public.progress_overview((select today from d)) -> 'plans'), 7, 'Standard: plans of 7 days only');
select is(public.progress_overview((select today from d)) -> 'habit_logs', 'null'::jsonb, 'Standard: no habit rates');
select is(public.progress_overview((select today from d)) -> 'energy', 'null'::jsonb, 'Standard: no energy');
select throws_ok($$ select * from public.my_reflections(0) $$, '42501', 'premium_required', 'Standard: no reflections in Progress');
select ok(cardinality(public.my_done_days()) >= 20, 'Standard: the streak keeps all done days');

-- ---- Move to Standard: the program in progress and its contents stay ----------------------
select is((select count(*)::int from public.programs where id = 'PR2'), 1, 'premium program in progress still readable');
select is((select count(*)::int from public.exercises
           where id = (select main_exercise_id from public.program_steps where program_id = 'PR2' and day_index = 12)),
  1, 'its premium step exercise still readable');
select is((select count(*)::int from public.exercises where id = 'E287'), 0, 'another premium exercise hidden');
reset role;
select is((select program_id || ' ' || program_day from public.profiles where user_id = '00000000-0000-0000-0000-0000000022a1'),
  'PR2 12', 'program and day unchanged by the move');

select * from finish();
rollback;
