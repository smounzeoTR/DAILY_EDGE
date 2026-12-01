-- Lot 11: account for the App Store and Google Play reviewers. One address only
-- (app_settings.review_account_email, written by `npm run review:seed`) signs in with a password;
-- every other account keeps the e-mail code. The account gets Premium through review_access.

alter table public.profiles add column review_access boolean not null default false;
-- Not writable by users (profiles updates are granted column by column)

insert into public.app_settings (key, value) values ('review_account_email', '""')
on conflict (key) do nothing;

-- entitlement(): paid or granted right > review access > beta tester > trial > none
create or replace function public.entitlement(p_user_id uuid)
returns text
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_sub public.subscriptions;
  v_beta boolean;
  v_review boolean;
begin
  if p_user_id is null then
    return 'none';
  end if;
  if not ((select auth.uid()) is null or (select auth.uid()) = p_user_id or public.is_admin()) then
    return 'none';
  end if;
  select * into v_sub from public.subscriptions where user_id = p_user_id;
  if v_sub.user_id is not null and (
       (v_sub.status in ('active', 'canceled')
        and (v_sub.current_period_end is null or v_sub.current_period_end > now()))
       or v_sub.status = 'grace') then
    return v_sub.plan::text;
  end if;
  select beta_tester, review_access into v_beta, v_review
  from public.profiles where user_id = p_user_id;
  if coalesce(v_review, false) then
    return 'premium';
  end if;
  if coalesce(v_beta, false)
     and now() <= (public.app_setting_text('beta_premium_until'))::timestamptz then
    return 'premium';
  end if;
  if v_sub.status = 'trialing' and v_sub.trial_ends_at > now() then
    return v_sub.plan::text;
  end if;
  return 'none';
end;
$$;

-- Sign-in screen: true only for the reviewers' address (asks a password instead of a code)
create function public.uses_password_sign_in(p_email text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(public.app_setting_text('review_account_email'), '') <> ''
    and lower(trim(p_email)) = lower(trim(public.app_setting_text('review_account_email')));
$$;
revoke all on function public.uses_password_sign_in(text) from public;
grant execute on function public.uses_password_sign_in(text) to anon, authenticated;

-- Deployment check: accounts holding a password, other than the reviewers' one (expected: none)
create function public.password_accounts_besides_review()
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select count(*)::integer from auth.users
  where coalesce(encrypted_password, '') <> ''
    and lower(coalesce(email, '')) <> lower(coalesce(public.app_setting_text('review_account_email'), ''));
$$;
revoke all on function public.password_accounts_besides_review() from public, anon, authenticated;
grant execute on function public.password_accounts_besides_review() to service_role;
