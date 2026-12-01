-- Lot 11b: store state applied from RevenueCat, webhook idempotence, right order
-- (Founders > active subscription > beta tester > trial > none), billing grace, founders race.
begin;
create extension if not exists pgtap with schema extensions;

select plan(14);

insert into auth.users (id, email, raw_user_meta_data)
select ('00000000-0000-0000-0000-0000000023a' || n)::uuid, 'rc' || n || '@example.test',
       '{"timezone":"Europe/Paris"}'::jsonb
from generate_series(1, 4) n;
update public.profiles set onboarded_at = now()
where user_id::text like '00000000-0000-0000-0000-0000000023a%';
select set_config('request.jwt.claims', '{"role":"service_role"}', true);

-- ---- Idempotence ----------------------------------------------------------------------
select is(public.record_revenuecat_event('evt-1', 'INITIAL_PURCHASE', 'x', 'SANDBOX'), true, 'new event recorded');
select is(public.record_revenuecat_event('evt-1', 'INITIAL_PURCHASE', 'x', 'SANDBOX'), false, 'retry ignored');
select is((select count(*)::int from public.revenuecat_events where id = 'evt-1'), 1, 'recorded once');

-- ---- No store right: the trial is left untouched --------------------------------------
select public.apply_store_state('00000000-0000-0000-0000-0000000023a1', '{"active": false}');
select is((select status from public.subscriptions where user_id = '00000000-0000-0000-0000-0000000023a1'),
  'trialing', 'trial untouched by an inactive store state');

-- ---- Standard subscription wins over the beta tester premium ----------------------------
update public.profiles set beta_tester = true where user_id = '00000000-0000-0000-0000-0000000023a2';
select is(public.entitlement('00000000-0000-0000-0000-0000000023a2'), 'premium', 'beta tester: premium');
select public.apply_store_state('00000000-0000-0000-0000-0000000023a2', jsonb_build_object(
  'active', true, 'plan', 'standard', 'status', 'active', 'product_id', 'de_standard_annual',
  'period_end', now() + interval '1 year', 'lifetime', false));
select is(public.entitlement('00000000-0000-0000-0000-0000000023a2'), 'standard',
  'an active subscription comes before the beta tester right');

-- ---- Billing grace: access kept while RevenueCat reports it ----------------------------
select public.apply_store_state('00000000-0000-0000-0000-0000000023a3', jsonb_build_object(
  'active', true, 'plan', 'premium', 'status', 'grace', 'product_id', 'de_premium_monthly',
  'period_end', now() - interval '2 days', 'lifetime', false));
select is(public.entitlement('00000000-0000-0000-0000-0000000023a3'), 'premium', 'grace: premium kept');
select public.apply_store_state('00000000-0000-0000-0000-0000000023a3', '{"active": false}');
select is((select status from public.subscriptions where user_id = '00000000-0000-0000-0000-0000000023a3'),
  'expired', 'store right ended: expired');
select is(public.entitlement('00000000-0000-0000-0000-0000000023a3'), 'none', 'trial over and no store right: none');
select throws_ok($$ select public.apply_store_state('00000000-0000-0000-0000-0000000023a3',
    '{"active": true, "plan": "gold", "status": "active"}') $$,
  '22023', 'invalid_store_state', 'unknown plan refused');

-- ---- Founders: lifetime, a race beyond the places is honoured and alerted ----------------
update public.app_settings set value = '1' where key = 'founders_places';
delete from public.ops_alerts where kind = 'founders_oversold';
select public.apply_store_state(('00000000-0000-0000-0000-0000000023a' || n)::uuid, jsonb_build_object(
  'active', true, 'plan', 'premium', 'status', 'active', 'product_id', 'de_premium_lifetime',
  'period_end', null, 'lifetime', true))
from generate_series(1, 2) n;
select is(public.entitlement('00000000-0000-0000-0000-0000000023a1'), 'premium', 'lifetime: premium');
select is((select current_period_end from public.subscriptions where user_id = '00000000-0000-0000-0000-0000000023a2'),
  null, 'lifetime: no end (it replaces the Standard subscription right)');
select ok((select count(*) from public.subscriptions where store_product_id = 'de_premium_lifetime' and status = 'active') >= 2,
  'second lifetime purchase honoured despite 1 place');
select is((select count(*)::int from public.ops_alerts where kind = 'founders_oversold'), 1, 'ops alerted');

select * from finish();
rollback;
