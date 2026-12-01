-- Reviewers' account: shown as a granted Premium (no trial, no end-of-trial reminders)
create or replace function public.my_subscription()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_sub public.subscriptions;
  v_profile public.profiles;
  v_right text;
  v_review boolean;
begin
  if v_user_id is null then
    raise exception using errcode = '42501', message = 'not_authenticated';
  end if;
  perform public.enforce_plan_limits(v_user_id);
  v_right := public.entitlement(v_user_id);
  select * into v_sub from public.subscriptions where user_id = v_user_id;
  select * into v_profile from public.profiles where user_id = v_user_id;
  -- A store purchase made by a reviewer is shown as such
  v_review := v_profile.review_access
    and not (v_sub.provider = 'revenuecat' and v_sub.status in ('active', 'canceled', 'grace'));
  return jsonb_build_object(
    'entitlement', v_right,
    'plan', case when v_review then 'premium'::public.subscription_plan else v_sub.plan end,
    'status', case when v_review then 'active' else v_sub.status end,
    'provider', case when v_review then 'admin' else v_sub.provider end,
    'store_product_id', case when v_review then null else v_sub.store_product_id end,
    'trial_ends_at', case when v_review then null else v_sub.trial_ends_at end,
    'current_period_end', case when v_review then null else v_sub.current_period_end end,
    'lifetime', not v_review and v_sub.status = 'active' and v_sub.current_period_end is null
      and v_sub.plan = 'premium',
    'beta_until', case when v_profile.beta_tester and not v_review
      then (public.app_setting_text('beta_premium_until'))::timestamptz end,
    'habit_limit', case v_right when 'premium' then 6 when 'standard' then 3 else 0 end,
    'habit_choice_pending', v_profile.habit_choice_pending_at is not null);
end;
$$;
