-- Lot 11a: subscriptions without payment. Two plans (standard, premium), a 14-day premium trial
-- from the end of the onboarding, a single entitlement() checked by the server, content levels,
-- limits enforced by the database and blocking once the trial ends without a subscription.

-- ---------------------------------------------------------------------------
-- Settings
-- ---------------------------------------------------------------------------
insert into public.app_settings (key, value) values
  ('trial_days', '14'),
  -- Beta testers: premium offered until this instant, then their own subscription
  ('beta_premium_until', '"2027-01-31T23:59:59+01:00"'),
  -- "Janvier 1 %": annual premium at a launch price (store offer), shown in this window
  ('launch_offer_start', '"2027-01-04T00:00:00+01:00"'),
  ('launch_offer_end', '"2027-01-31T23:59:59+01:00"'),
  -- Founders: lifetime premium, limited places, waitlist and beta testers only
  ('founders_sale_start', '"2027-01-04T00:00:00+01:00"'),
  ('founders_early_start', '"2027-01-02T00:00:00+01:00"'),
  ('founders_sale_end', '"2027-01-31T23:59:59+01:00"'),
  ('founders_places', '500'),
  ('founders_early_rank', '100')
on conflict (key) do nothing;

create function public.app_setting_text(p_key text)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select value #>> '{}' from public.app_settings where key = p_key;
$$;
revoke all on function public.app_setting_text(text) from public, anon, authenticated;
grant execute on function public.app_setting_text(text) to service_role;

-- ---------------------------------------------------------------------------
-- Subscriptions
-- ---------------------------------------------------------------------------
alter table public.subscriptions
  add column trial_ends_at timestamptz,
  add column store_product_id text check (char_length(store_product_id) <= 100);
alter table public.subscriptions alter column plan set default 'standard';
alter table public.subscriptions alter column status set default 'expired';

alter table public.profiles
  add column beta_tester boolean not null default false,
  -- Set when habits were paused by a move to Standard (the app asks which ones to keep)
  add column habit_choice_pending_at timestamptz;

alter table public.user_habits
  add column paused_reason text check (paused_reason in ('plan_limit'));

-- Existing accounts (decision of 30 November 2026): every real account is a beta tester;
-- onboarded accounts get premium until the beta date, as a trial.
update public.subscriptions set provider = 'admin' where provider = 'beta_grant';
update public.profiles p set beta_tester = true
from auth.users u
where u.id = p.user_id and u.email not like '%@daily-edge.local';
update public.subscriptions s
set plan = 'premium', status = 'trialing',
    trial_ends_at = (public.app_setting_text('beta_premium_until'))::timestamptz,
    updated_at = now()
from public.profiles p
where p.user_id = s.user_id and p.onboarded_at is not null
  and not (s.provider = 'admin' and s.plan = 'premium' and s.status = 'active');
update public.subscriptions s
set plan = 'standard', status = 'expired', provider = null, current_period_end = null,
    updated_at = now()
from public.profiles p
where p.user_id = s.user_id and p.onboarded_at is null and s.plan = 'free';

alter table public.subscriptions
  add constraint subscriptions_plan_paid check (plan in ('standard', 'premium')),
  add constraint subscriptions_status_known
    check (status in ('trialing', 'active', 'grace', 'expired', 'canceled')),
  add constraint subscriptions_provider_known
    check (provider is null or provider in ('revenuecat', 'admin', 'dev'));

-- New accounts: no right until the trial starts (end of the onboarding)
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  v_locale text := meta ->> 'locale';
  v_timezone text := meta ->> 'timezone';
begin
  if v_locale is null or v_locale not in ('fr', 'en') then
    v_locale := 'fr';
  end if;
  if v_timezone is null
    or not exists (select 1 from pg_catalog.pg_timezone_names where name = v_timezone) then
    v_timezone := 'Europe/Paris';
  end if;
  insert into public.profiles (user_id, display_name, locale, timezone)
  values (new.id, nullif(trim(meta ->> 'display_name'), ''), v_locale, v_timezone);
  insert into public.subscriptions (user_id, plan, status)
  values (new.id, 'standard', 'expired');
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- entitlement(): the single check (premium, standard or none)
-- ---------------------------------------------------------------------------
create function public.entitlement(p_user_id uuid)
returns text
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_sub public.subscriptions;
  v_beta boolean;
begin
  if p_user_id is null then
    return 'none';
  end if;
  -- A user may only ask about themselves (server and admins: anyone)
  if not ((select auth.uid()) is null or (select auth.uid()) = p_user_id or public.is_admin()) then
    return 'none';
  end if;
  select beta_tester into v_beta from public.profiles where user_id = p_user_id;
  if coalesce(v_beta, false)
     and now() <= (public.app_setting_text('beta_premium_until'))::timestamptz then
    return 'premium';
  end if;
  select * into v_sub from public.subscriptions where user_id = p_user_id;
  if v_sub.user_id is null then
    return 'none';
  end if;
  if v_sub.status = 'trialing' and v_sub.trial_ends_at > now() then
    return v_sub.plan::text;
  end if;
  -- canceled: the paid period runs to its end; lifetime: no end
  if v_sub.status in ('active', 'grace', 'canceled')
     and (v_sub.current_period_end is null or v_sub.current_period_end > now()) then
    return v_sub.plan::text;
  end if;
  return 'none';
end;
$$;
revoke all on function public.entitlement(uuid) from public, anon;
grant execute on function public.entitlement(uuid) to authenticated, service_role;

-- Kept as an alias (lot 7 callers)
create or replace function public.is_premium(p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.entitlement(p_user_id) = 'premium';
$$;

-- The 14-day premium trial starts when the onboarding is completed
create function public.start_trial_on_onboarding()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.onboarded_at is not null and old.onboarded_at is null then
    update public.subscriptions
    set plan = 'premium', status = 'trialing',
        trial_ends_at = now() + make_interval(days => coalesce(
          (public.app_setting_text('trial_days'))::integer, 14)),
        updated_at = now()
    where user_id = new.user_id and status = 'expired' and trial_ends_at is null;
  end if;
  return new;
end;
$$;
revoke all on function public.start_trial_on_onboarding() from public, anon, authenticated;
create trigger profiles_start_trial after update of onboarded_at on public.profiles
  for each row execute function public.start_trial_on_onboarding();

-- ---------------------------------------------------------------------------
-- Content levels: the launch catalogue is standard, anything added later premium by default
-- ---------------------------------------------------------------------------
create type public.content_tier as enum ('standard', 'premium');
alter table public.principles add column tier public.content_tier not null default 'premium';
alter table public.exercises add column tier public.content_tier not null default 'premium';
alter table public.habit_templates add column tier public.content_tier not null default 'premium';
alter table public.programs add column tier public.content_tier not null default 'premium';
update public.principles set tier = 'standard';
update public.exercises set tier = 'standard';
update public.habit_templates set tier = 'standard';
update public.programs set tier = 'standard';

-- Reading: published and standard, or a premium right (admins: everything, other policies)
drop policy principles_read_published on public.principles;
drop policy exercises_read_published on public.exercises;
drop policy habit_templates_read_published on public.habit_templates;
drop policy programs_read_published on public.programs;
create policy principles_read_published on public.principles for select to anon
  using (status = 'published' and tier = 'standard');
create policy principles_read_entitled on public.principles for select to authenticated
  using (status = 'published'
    and (tier = 'standard' or (select public.entitlement((select auth.uid()))) = 'premium'));
create policy exercises_read_published on public.exercises for select to anon
  using (status = 'published' and tier = 'standard');
create policy exercises_read_entitled on public.exercises for select to authenticated
  using (status = 'published'
    and (tier = 'standard' or (select public.entitlement((select auth.uid()))) = 'premium'));
create policy habit_templates_read_published on public.habit_templates for select to anon
  using (status = 'published' and tier = 'standard');
create policy habit_templates_read_entitled on public.habit_templates for select to authenticated
  using (status = 'published'
    and (tier = 'standard' or (select public.entitlement((select auth.uid()))) = 'premium'));
create policy programs_read_published on public.programs for select to anon
  using (status = 'published' and tier = 'standard');
create policy programs_read_entitled on public.programs for select to authenticated
  using (status = 'published'
    and (tier = 'standard' or (select public.entitlement((select auth.uid()))) = 'premium'));

-- Number of premium contents a Standard account does not see (library teaser)
create function public.premium_content_counts()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'principles', (select count(*) from public.principles where status = 'published' and tier = 'premium'),
    'exercises', (select count(*) from public.exercises where status = 'published' and tier = 'premium'),
    'habits', (select count(*) from public.habit_templates where status = 'published' and tier = 'premium'),
    'programs', (select count(*) from public.programs where status = 'published' and tier = 'premium'));
$$;
revoke all on function public.premium_content_counts() from public, anon;
grant execute on function public.premium_content_counts() to authenticated;

-- ---------------------------------------------------------------------------
-- Limits enforced by the database
-- ---------------------------------------------------------------------------
-- Active habits: 3 (Standard) or 6 (Premium); premium habit templates need Premium
create or replace function public.check_active_habits_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_premium boolean := public.entitlement(new.user_id) = 'premium';
begin
  if new.active and (
    select count(*) from public.user_habits
    where user_id = new.user_id and active and id <> new.id
  ) >= (case when v_premium then 6 else 3 end) then
    raise exception using errcode = '22023', message = 'too_many_habits';
  end if;
  if tg_op = 'INSERT' and new.template_id is not null and not v_premium
     and coalesce((select auth.role()), '') = 'authenticated'
     and exists (select 1 from public.habit_templates where id = new.template_id and tier = 'premium') then
    raise exception using errcode = '42501', message = 'premium_required';
  end if;
  return new;
end;
$$;

-- Program: changing it, or a premium program, needs Premium (app requests only)
create function public.check_program_entitlement()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if coalesce((select auth.role()), '') = 'authenticated'
     and new.program_id is distinct from old.program_id
     and public.entitlement(new.user_id) <> 'premium'
     and (old.program_id is not null
       or exists (select 1 from public.programs where id = new.program_id and tier = 'premium')) then
    raise exception using errcode = '42501', message = 'premium_required';
  end if;
  return new;
end;
$$;
revoke all on function public.check_program_entitlement() from public, anon, authenticated;
create trigger profiles_program_entitlement before update of program_id on public.profiles
  for each row execute function public.check_program_entitlement();

-- A premium exercise cannot be added to the day without Premium
create function public.check_plan_item_entitlement()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if coalesce((select auth.role()), '') = 'authenticated'
     and exists (select 1 from public.exercises where id = new.exercise_id and tier = 'premium')
     and public.entitlement(new.user_id) <> 'premium' then
    raise exception using errcode = '42501', message = 'premium_required';
  end if;
  return new;
end;
$$;
revoke all on function public.check_plan_item_entitlement() from public, anon, authenticated;
create trigger plan_items_entitlement before insert or update of exercise_id on public.plan_items
  for each row execute function public.check_plan_item_entitlement();

-- Habit notebook: written with Premium, always readable
create function public.check_habit_note_entitlement()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.entity_type = 'habit'
     and coalesce((select auth.role()), '') = 'authenticated'
     and public.entitlement(new.user_id) <> 'premium' then
    raise exception using errcode = '42501', message = 'premium_required';
  end if;
  return new;
end;
$$;
revoke all on function public.check_habit_note_entitlement() from public, anon, authenticated;
create trigger notes_habit_entitlement before insert or update on public.notes
  for each row execute function public.check_habit_note_entitlement();

-- No right (trial over, no subscription): app writes are refused once onboarded. Still allowed:
-- reading, the profile (consents, deletion request), deleting notes, export.
create function public.require_subscription_for_write()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if coalesce((select auth.role()), '') = 'authenticated'
     and exists (select 1 from public.profiles
                 where user_id = (select auth.uid()) and onboarded_at is not null)
     and public.entitlement((select auth.uid())) = 'none' then
    raise exception using errcode = '42501', message = 'subscription_required';
  end if;
  return coalesce(new, old);
end;
$$;
revoke all on function public.require_subscription_for_write() from public, anon, authenticated;
create trigger daily_plans_subscription before insert or update on public.daily_plans
  for each row execute function public.require_subscription_for_write();
create trigger plan_items_subscription before insert or update on public.plan_items
  for each row execute function public.require_subscription_for_write();
create trigger checkins_subscription before insert or update on public.checkins
  for each row execute function public.require_subscription_for_write();
create trigger habit_logs_subscription before insert or update or delete on public.habit_logs
  for each row execute function public.require_subscription_for_write();
create trigger user_habits_subscription before insert or update or delete on public.user_habits
  for each row execute function public.require_subscription_for_write();
create trigger goals_subscription before insert or update on public.goals
  for each row execute function public.require_subscription_for_write();
create trigger notes_subscription before insert or update on public.notes
  for each row execute function public.require_subscription_for_write();
create trigger favorites_subscription before insert on public.favorites
  for each row execute function public.require_subscription_for_write();
create trigger weekly_reviews_subscription before update on public.weekly_reviews
  for each row execute function public.require_subscription_for_write();

-- ---------------------------------------------------------------------------
-- Move to Standard: nothing deleted, habits beyond 3 paused, then the user chooses
-- ---------------------------------------------------------------------------
create function public.enforce_plan_limits(p_user_id uuid)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_paused integer := 0;
begin
  if public.entitlement(p_user_id) = 'premium' then
    update public.profiles set habit_choice_pending_at = null
    where user_id = p_user_id and habit_choice_pending_at is not null;
    return 0;
  end if;
  -- None: the account is blocked anyway; nothing to change until a plan is chosen
  if public.entitlement(p_user_id) <> 'standard' then
    return 0;
  end if;
  with ranked as (
    select id, row_number() over (order by created_at, id) as n
    from public.user_habits where user_id = p_user_id and active
  )
  update public.user_habits h
  set active = false, paused_reason = 'plan_limit'
  from ranked r
  where r.id = h.id and r.n > 3;
  get diagnostics v_paused = row_count;
  if v_paused > 0 then
    update public.profiles set habit_choice_pending_at = now() where user_id = p_user_id;
  end if;
  return v_paused;
end;
$$;
revoke all on function public.enforce_plan_limits(uuid) from public, anon, authenticated;
grant execute on function public.enforce_plan_limits(uuid) to service_role;

-- The user keeps up to their limit among active habits and those paused by the plan
create function public.choose_kept_habits(p_habit_ids uuid[])
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_limit integer;
begin
  if v_user_id is null then
    raise exception using errcode = '42501', message = 'not_authenticated';
  end if;
  v_limit := case public.entitlement(v_user_id) when 'premium' then 6 when 'standard' then 3 else 0 end;
  if v_limit = 0 then
    raise exception using errcode = '42501', message = 'subscription_required';
  end if;
  if coalesce(array_length(p_habit_ids, 1), 0) not between 1 and v_limit
     or exists (
       select 1 from unnest(p_habit_ids) as k(id)
       where not exists (
         select 1 from public.user_habits h
         where h.id = k.id and h.user_id = v_user_id
           and (h.active or h.paused_reason = 'plan_limit'))) then
    raise exception using errcode = '22023', message = 'invalid_habits';
  end if;
  -- Pause first, then resume (the active limit is checked row by row)
  update public.user_habits
  set active = false, paused_reason = 'plan_limit'
  where user_id = v_user_id and active and not (id = any (p_habit_ids));
  update public.user_habits
  set active = true, paused_reason = null
  where user_id = v_user_id and id = any (p_habit_ids) and not active;
  update public.profiles set habit_choice_pending_at = null where user_id = v_user_id;
end;
$$;
revoke all on function public.choose_kept_habits(uuid[]) from public, anon;
grant execute on function public.choose_kept_habits(uuid[]) to authenticated;

-- ---------------------------------------------------------------------------
-- What the app shows: my subscription, and the offers
-- ---------------------------------------------------------------------------
create function public.my_subscription()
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
begin
  if v_user_id is null then
    raise exception using errcode = '42501', message = 'not_authenticated';
  end if;
  perform public.enforce_plan_limits(v_user_id);
  v_right := public.entitlement(v_user_id);
  select * into v_sub from public.subscriptions where user_id = v_user_id;
  select * into v_profile from public.profiles where user_id = v_user_id;
  return jsonb_build_object(
    'entitlement', v_right,
    'plan', v_sub.plan,
    'status', v_sub.status,
    'provider', v_sub.provider,
    'store_product_id', v_sub.store_product_id,
    'trial_ends_at', v_sub.trial_ends_at,
    'current_period_end', v_sub.current_period_end,
    'lifetime', v_sub.status = 'active' and v_sub.current_period_end is null
      and v_sub.plan = 'premium',
    'beta_until', case when v_profile.beta_tester
      then (public.app_setting_text('beta_premium_until'))::timestamptz end,
    'habit_limit', case v_right when 'premium' then 6 when 'standard' then 3 else 0 end,
    'habit_choice_pending', v_profile.habit_choice_pending_at is not null);
end;
$$;
revoke all on function public.my_subscription() from public, anon;
grant execute on function public.my_subscription() to authenticated;

-- Offers shown on the subscription screen. p_now is only honoured for the server and admins.
create function public.subscription_offers(p_now timestamptz default null)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_now timestamptz := now();
  v_email text;
  v_rank integer;
  v_waitlisted boolean := false;
  v_beta boolean := false;
  v_sold integer;
  v_places integer := coalesce((public.app_setting_text('founders_places'))::integer, 500);
  v_open_at timestamptz;
  v_open boolean;
  v_sub public.subscriptions;
begin
  if p_now is not null and ((select auth.uid()) is null or public.is_admin()) then
    v_now := p_now;
  end if;
  if v_user_id is not null then
    select lower(email) into v_email from auth.users where id = v_user_id;
    select (status = 'confirmed'), rank into v_waitlisted, v_rank
    from public.waitlist_entries where email = v_email;
    select beta_tester into v_beta from public.profiles where user_id = v_user_id;
    select * into v_sub from public.subscriptions where user_id = v_user_id;
  end if;
  v_waitlisted := coalesce(v_waitlisted, false);
  v_beta := coalesce(v_beta, false);
  -- The first ranks of the waitlist get the founders offer 48 hours earlier
  v_open_at := case
    when v_waitlisted and v_rank is not null
      and v_rank <= coalesce((public.app_setting_text('founders_early_rank'))::integer, 100)
    then (public.app_setting_text('founders_early_start'))::timestamptz
    else (public.app_setting_text('founders_sale_start'))::timestamptz end;
  v_open := v_now >= v_open_at
    and v_now <= (public.app_setting_text('founders_sale_end'))::timestamptz;
  select count(*) into v_sold from public.subscriptions
  where store_product_id = 'de_premium_lifetime' and status = 'active';
  return jsonb_build_object(
    'launch_offer', jsonb_build_object(
      'available', v_now >= (public.app_setting_text('launch_offer_start'))::timestamptz
        and v_now <= (public.app_setting_text('launch_offer_end'))::timestamptz,
      'ends_at', (public.app_setting_text('launch_offer_end'))::timestamptz),
    'founders', jsonb_build_object(
      'eligible', v_waitlisted or v_beta,
      'early_access', v_waitlisted and v_open_at < (public.app_setting_text('founders_sale_start'))::timestamptz,
      'opens_at', v_open_at,
      'ends_at', (public.app_setting_text('founders_sale_end'))::timestamptz,
      'open', v_open,
      'places', v_places,
      'remaining', greatest(v_places - v_sold, 0),
      'available', (v_waitlisted or v_beta) and v_open and v_sold < v_places
        and not (coalesce(v_sub.store_product_id, '') = 'de_premium_lifetime'
                 and v_sub.status = 'active'),
      -- The lifetime purchase does not cancel a running store subscription by itself
      'has_running_subscription', coalesce(v_sub.status, '') = 'active'
        and v_sub.current_period_end is not null
        and coalesce(v_sub.provider, '') in ('revenuecat', 'dev')));
end;
$$;
revoke all on function public.subscription_offers(timestamptz) from public, anon;
grant execute on function public.subscription_offers(timestamptz) to authenticated, service_role;

-- ---------------------------------------------------------------------------
-- Local demonstration (allow_plan_toggle, only true in seeds/local_dev.sql)
-- ---------------------------------------------------------------------------
create function public.dev_subscribe(p_plan public.subscription_plan, p_period text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
begin
  if v_user_id is null then
    raise exception using errcode = '42501', message = 'not_authenticated';
  end if;
  if not public.app_setting_enabled('allow_plan_toggle') then
    raise exception using errcode = '42501', message = 'plan_toggle_disabled';
  end if;
  if p_plan not in ('standard', 'premium') or p_period not in ('monthly', 'annual', 'lifetime')
     or (p_period = 'lifetime' and p_plan <> 'premium') then
    raise exception using errcode = '22023', message = 'invalid_plan';
  end if;
  update public.subscriptions
  set plan = p_plan, status = 'active', provider = 'dev',
      store_product_id = 'de_' || p_plan || '_' || p_period,
      current_period_end = case p_period
        when 'monthly' then now() + interval '1 month'
        when 'annual' then now() + interval '1 year' end,
      updated_at = now()
  where user_id = v_user_id;
  perform public.enforce_plan_limits(v_user_id);
end;
$$;
revoke all on function public.dev_subscribe(public.subscription_plan, text) from public, anon;
grant execute on function public.dev_subscribe(public.subscription_plan, text) to authenticated;

-- Ends one's own trial (and beta premium) now, to see the blocking screen
create function public.dev_end_trial()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
begin
  if v_user_id is null or not public.app_setting_enabled('allow_plan_toggle') then
    raise exception using errcode = '42501', message = 'plan_toggle_disabled';
  end if;
  update public.profiles set beta_tester = false where user_id = v_user_id;
  update public.subscriptions
  set status = 'trialing', trial_ends_at = now() - interval '1 second', provider = null,
      store_product_id = null, current_period_end = null, updated_at = now()
  where user_id = v_user_id;
end;
$$;
revoke all on function public.dev_end_trial() from public, anon;
grant execute on function public.dev_end_trial() to authenticated;

-- Lot 7 switch, kept for local use: premium or standard, active without end
create or replace function public.dev_set_plan(p_plan public.subscription_plan)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
begin
  if v_user_id is null then
    raise exception using errcode = '42501', message = 'not_authenticated';
  end if;
  if not public.app_setting_enabled('allow_plan_toggle') then
    raise exception using errcode = '42501', message = 'plan_toggle_disabled';
  end if;
  update public.subscriptions
  set plan = case when p_plan = 'premium' then 'premium' else 'standard' end::public.subscription_plan,
      status = 'active', provider = 'dev', store_product_id = null,
      current_period_end = null, updated_at = now()
  where user_id = v_user_id;
  perform public.enforce_plan_limits(v_user_id);
end;
$$;

-- ---------------------------------------------------------------------------
-- Administration: premium granted by an admin (teams, beta testers), provider admin
-- ---------------------------------------------------------------------------
create or replace function public.admin_grant_premium(p_email text, p_until date)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid;
  v_today date := (now() at time zone 'Europe/Paris')::date;
  v_end timestamptz;
begin
  perform public.require_admin();
  if p_until is null or p_until < v_today or p_until > v_today + 366 then
    raise exception using errcode = '22023', message = 'invalid_until';
  end if;
  select id into v_user_id from auth.users where lower(email) = lower(trim(p_email));
  if v_user_id is null then
    raise exception using errcode = 'P0002', message = 'user_not_found';
  end if;
  v_end := ((p_until + 1)::timestamp at time zone 'Europe/Paris');
  insert into public.subscriptions (user_id, plan, provider, status, current_period_end)
  values (v_user_id, 'premium', 'admin', 'active', v_end)
  on conflict (user_id) do update
    set plan = 'premium', provider = 'admin', status = 'active', store_product_id = null,
        current_period_end = excluded.current_period_end, updated_at = now();
  perform public.enforce_plan_limits(v_user_id);
  insert into public.admin_audit (admin_id, action, target_user_id, detail)
  values ((select auth.uid()), 'grant_premium', v_user_id, jsonb_build_object('until', p_until));
  return jsonb_build_object('user_id', v_user_id, 'until', p_until);
end;
$$;

create or replace function public.admin_revoke_premium(p_email text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid;
begin
  perform public.require_admin();
  select id into v_user_id from auth.users where lower(email) = lower(trim(p_email));
  if v_user_id is null then
    raise exception using errcode = 'P0002', message = 'user_not_found';
  end if;
  -- Only an admin grant is withdrawn (store subscriptions are managed by the stores)
  update public.subscriptions
  set status = 'expired', provider = null, current_period_end = now(), updated_at = now()
  where user_id = v_user_id and provider = 'admin';
  perform public.enforce_plan_limits(v_user_id);
  insert into public.admin_audit (admin_id, action, target_user_id)
  values ((select auth.uid()), 'revoke_premium', v_user_id);
end;
$$;

-- Beta tester flag, corrected case by case from the administration
create function public.admin_set_beta_tester(p_email text, p_beta boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid;
begin
  perform public.require_admin();
  select id into v_user_id from auth.users where lower(email) = lower(trim(p_email));
  if v_user_id is null then
    raise exception using errcode = 'P0002', message = 'user_not_found';
  end if;
  update public.profiles set beta_tester = p_beta where user_id = v_user_id;
  perform public.enforce_plan_limits(v_user_id);
  insert into public.admin_audit (admin_id, action, target_user_id, detail)
  values ((select auth.uid()), 'set_beta_tester', v_user_id, jsonb_build_object('beta', p_beta));
end;
$$;
revoke all on function public.admin_set_beta_tester(text, boolean) from public, anon;
grant execute on function public.admin_set_beta_tester(text, boolean) to authenticated;
