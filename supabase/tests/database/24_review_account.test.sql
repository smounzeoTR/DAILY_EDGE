-- Lot 11: reviewers' account (password sign-in for one address only, Premium by review_access).
begin;
create extension if not exists pgtap with schema extensions;

select plan(12);

insert into auth.users (id, email, raw_user_meta_data, encrypted_password) values
  ('00000000-0000-0000-0000-0000000024a1', 'rev24@example.test', '{"timezone":"Europe/Paris"}',
   extensions.crypt('a-long-review-password', extensions.gen_salt('bf'))),
  ('00000000-0000-0000-0000-0000000024a2', 'someone@example.test', '{"timezone":"Europe/Paris"}', '');
update public.profiles set onboarded_at = now()
where user_id in ('00000000-0000-0000-0000-0000000024a1', '00000000-0000-0000-0000-0000000024a2');
-- Both trials over
update public.subscriptions set trial_ends_at = now() - interval '1 day'
where user_id in ('00000000-0000-0000-0000-0000000024a1', '00000000-0000-0000-0000-0000000024a2');
update public.app_settings set value = '"Rev24@Example.test"' where key = 'review_account_email';

select is(public.uses_password_sign_in(' rev24@example.test '), true, 'reviewers address: password');
select is(public.uses_password_sign_in('someone@example.test'), false, 'any other address: e-mail code');
update public.app_settings set value = '""' where key = 'review_account_email';
select is(public.uses_password_sign_in(''), false, 'no reviewers address configured: never a password');
update public.app_settings set value = '"rev24@example.test"' where key = 'review_account_email';

-- Local data may hold password accounts (integration tests): compare with a baseline
create temp table baseline as
  select public.password_accounts_besides_review() - (select count(*)::int from auth.users
    where coalesce(encrypted_password, '') <> '' and id::text not like '00000000-0000-0000-0000-0000000024a%') as n;
select is((select n from baseline), 0, 'the reviewers account is not counted');
update auth.users set encrypted_password = 'x' where id = '00000000-0000-0000-0000-0000000024a2';
select is(public.password_accounts_besides_review() - (select count(*)::int from auth.users
    where coalesce(encrypted_password, '') <> '' and id::text not like '00000000-0000-0000-0000-0000000024a%'),
  1, 'another password account is counted');

select is(public.entitlement('00000000-0000-0000-0000-0000000024a1'), 'none', 'trial over: none');
update public.profiles set review_access = true where user_id = '00000000-0000-0000-0000-0000000024a1';
select is(public.entitlement('00000000-0000-0000-0000-0000000024a1'), 'premium', 'review access: premium');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000024a1","role":"authenticated"}', true);
select is(public.my_subscription() ->> 'provider', 'admin', 'reviewers account shown as a granted Premium, no trial');
reset role;

-- Users can neither grant themselves the flag nor call the deployment check
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000024a2","role":"authenticated"}', true);
select throws_ok($$ update public.profiles set review_access = true
                    where user_id = '00000000-0000-0000-0000-0000000024a2' $$,
  '42501', null, 'review_access not writable by users');
select throws_ok($$ select public.password_accounts_besides_review() $$,
  '42501', null, 'deployment check not callable by users');

reset role;
select ok(has_function_privilege('service_role', 'public.uses_password_sign_in(text)', 'execute'),
  'service role may read the reviewers address rule');
select ok(has_function_privilege('service_role', 'public.password_accounts_besides_review()', 'execute'),
  'service role may run the deployment check');

select * from finish();
rollback;
